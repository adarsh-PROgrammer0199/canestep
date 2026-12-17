import crypto from "crypto";
import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface Esp32TelemetrySample {
  distanceCm: number | null;
  noEcho: boolean;
  objectNear: boolean;
  waterDetected: boolean;
  waterRaw: number | null;
  pitch: number;
  roll: number;
  tilted: boolean;
  alarmActive: boolean;
  buzzerOn: boolean;
  muted: boolean;
  muteRemaining: number;
  deviceId: string;
  receivedAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const STALE_AFTER_MS = 6000;
const MAX_SSE_CLIENTS = 50;

// Thresholds matching the Canestep ESP32 sketch
const MAX_DISTANCE_CM = 55.0;
const TILT_THRESHOLD_DEG = 45.0;
const RAIN_WET_THRESHOLD = 1500;

// Server-side HMAC secret for accessible CAPTCHA challenge verification
const CAPTCHA_SECRET = process.env.CAPTCHA_SIGNING_SECRET || crypto.randomBytes(32).toString("hex");
const CAPTCHA_TTL_MS = 10 * 60 * 1000;

// Configurable 301 permanent redirects for legacy URLs
const REDIRECTS_301: Record<string, string> = {
  "/home": "/",
  "/old-home": "/",
  "/cane": "/#interactive-cane",
  "/sensors": "/#live-sensors",
  "/map": "/#area-map",
  "/privacy-policy": "/privacy",
  "/cookies": "/privacy",
  "/support": "/contact",
};

const KNOWN_SPA_PATHS = new Set(["/", "/privacy", "/contact"]);
const ALLOWED_TOPICS = new Set(["Cane Fit & Sizing", "ESP32 Wi-Fi Setup", "Caregiver Support", "General Question"]);

let latestSample: Esp32TelemetrySample | null = null;
let packetCount = 0;
const sseClients = new Set<express.Response>();
const contactRateLimiter = new Map<string, { count: number; resetAt: number }>();

function resolveBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return configured.replace(/\/+$/, "");
      }
    } catch {
      // Fall through to request host
    }
  }
  const host = req.get("host") || `localhost:${PORT}`;
  const proto = req.protocol === "https" ? "https" : "http";
  return `${proto}://${host}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toFiniteNumber(value: unknown, min: number, max: number): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(max, Math.max(min, value));
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return Math.min(max, Math.max(min, parsed));
    }
  }
  return null;
}

function toBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const norm = value.trim().toLowerCase();
    if (norm === "true" || norm === "1" || norm === "wet" || norm === "yes") return true;
    if (norm === "false" || norm === "0" || norm === "dry" || norm === "no") return false;
  }
  return null;
}

function sanitizeDeviceId(value: unknown): string {
  if (typeof value !== "string") return "ESP32_SENSOR";
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  return cleaned || "ESP32_SENSOR";
}

function signCaptchaPayload(answer: number, exp: number, nonce: string): string {
  const raw = `${answer}:${exp}:${nonce}`;
  const sig = crypto.createHmac("sha256", CAPTCHA_SECRET).update(raw).digest("hex");
  return Buffer.from(`${raw}:${sig}`).toString("base64url");
}

function verifyCaptchaToken(token: string, providedAnswer: number): boolean {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 4) return false;
    const [ansStr, expStr, nonce, sigHex] = parts;
    const expectedAnswer = Number(ansStr);
    const exp = Number(expStr);

    if (!Number.isInteger(expectedAnswer) || !Number.isFinite(exp) || Date.now() > exp) {
      return false;
    }

    const expectedSig = crypto.createHmac("sha256", CAPTCHA_SECRET).update(`${ansStr}:${expStr}:${nonce}`).digest("hex");
    const providedBuf = Buffer.from(sigHex, "hex");
    const expectedBuf = Buffer.from(expectedSig, "hex");
    if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
      return false;
    }

    return providedAnswer === expectedAnswer;
  } catch {
    return false;
  }
}

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  if (contactRateLimiter.size > 500) {
    contactRateLimiter.clear();
  }
  const entry = contactRateLimiter.get(clientKey);
  if (!entry || now > entry.resetAt) {
    contactRateLimiter.set(clientKey, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 5) {
    return false;
  }
  entry.count += 1;
  return true;
}

function buildTelemetryResponse() {
  const now = Date.now();
  const ageMs = latestSample ? Math.max(0, now - latestSample.receivedAt) : null;
  const connected = latestSample !== null && ageMs !== null && ageMs <= STALE_AFTER_MS;

  return {
    connected,
    stale: latestSample !== null && !connected,
    ageMs,
    packetCount,
    sample: latestSample,
  };
}

function broadcastTelemetry() {
  if (sseClients.size === 0) return;
  const payload = `data: ${JSON.stringify(buildTelemetryResponse())}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

async function startServer() {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "8kb" }));

  // 301 Redirects for legacy URLs
  app.use((req, res, next) => {
    if (req.method === "GET") {
      const target = REDIRECTS_301[req.path.toLowerCase()];
      if (target) {
        res.redirect(301, target);
        return;
      }
    }
    next();
  });

  // Dynamic robots.txt with live Sitemap URL
  app.get("/robots.txt", (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    res.type("text/plain; charset=utf-8");
    res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  // Dynamic XML Sitemap
  app.get("/sitemap.xml", (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const today = new Date().toISOString().split("T")[0];
    const entries = [
      { loc: `${baseUrl}/`, changefreq: "weekly", priority: "1.0" },
      { loc: `${baseUrl}/contact`, changefreq: "monthly", priority: "0.7" },
      { loc: `${baseUrl}/privacy`, changefreq: "yearly", priority: "0.4" },
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
    res.type("application/xml; charset=utf-8");
    res.send(xml);
  });

  // Accessible CAPTCHA challenge generator
  app.get("/api/contact/captcha", (_req, res) => {
    const a = crypto.randomInt(2, 12);
    const b = crypto.randomInt(1, 10);
    const answer = a + b;
    const exp = Date.now() + CAPTCHA_TTL_MS;
    const nonce = crypto.randomBytes(6).toString("hex");
    const token = signCaptchaPayload(answer, exp, nonce);

    res.setHeader("Cache-Control", "no-store");
    res.json({
      prompt: `What is ${a} + ${b}?`,
      token,
    });
  });

  // Contact & Inquiry Submission with CAPTCHA + Honeypot + Rate Limiting + Optional Email Notification
  app.post("/api/contact", async (req, res) => {
    const clientIp = req.ip || "unknown";
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: "Too many messages sent. Please wait a few minutes before trying again." });
      return;
    }

    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      res.status(400).json({ error: "Invalid request payload." });
      return;
    }

    const record = body as Record<string, unknown>;

    // Honeypot anti-bot field
    if (typeof record.website === "string" && record.website.trim().length > 0) {
      res.status(400).json({ error: "Spam check failed." });
      return;
    }

    const name = typeof record.name === "string" ? record.name.trim() : "";
    const email = typeof record.email === "string" ? record.email.trim() : "";
    const topic = typeof record.topic === "string" && ALLOWED_TOPICS.has(record.topic) ? record.topic : "General Question";
    const message = typeof record.message === "string" ? record.message.trim() : "";

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: "Please enter your name (2 to 80 characters)." });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email) || email.length > 120) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }

    if (message.length < 10 || message.length > 2000) {
      res.status(400).json({ error: "Please write a short message (10 to 2000 characters)." });
      return;
    }

    // Verify CAPTCHA (Google reCAPTCHA if configured & supplied, otherwise signed accessible math challenge)
    const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY?.trim();
    const recaptchaToken = typeof record.recaptchaToken === "string" ? record.recaptchaToken.trim() : "";

    if (recaptchaSecret && recaptchaToken) {
      try {
        const verifyRes = await fetch("https://www.google.com/recaptcha/api/siteverify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ secret: recaptchaSecret, response: recaptchaToken }).toString(),
        });
        const verifyData = (await verifyRes.json()) as { success?: boolean };
        if (!verifyData.success) {
          res.status(400).json({ error: "reCAPTCHA verification failed. Please try again." });
          return;
        }
      } catch {
        res.status(502).json({ error: "Unable to verify reCAPTCHA right now." });
        return;
      }
    } else {
      const captchaToken = typeof record.captchaToken === "string" ? record.captchaToken : "";
      const captchaAnswer = toFiniteNumber(record.captchaAnswer, 0, 100);
      if (!captchaToken || captchaAnswer === null || !verifyCaptchaToken(captchaToken, captchaAnswer)) {
        res.status(400).json({ error: "Security check answer did not match. Please solve the question and retry." });
        return;
      }
    }

    const submissionId = `CS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    // Optional real email notification via Resend when configured in server Secrets
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const toEmail = process.env.CONTACT_TO_EMAIL?.trim();
    let emailDelivered = false;

    if (resendKey && toEmail) {
      try {
        const mailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Canestep Contact <onboarding@resend.dev>",
            to: [toEmail],
            reply_to: email,
            subject: `[Canestep] ${topic} — ${name} (${submissionId})`,
            text: `Reference: ${submissionId}\nTopic: ${topic}\nFrom: ${name} <${email}>\n\n${message}`,
          }),
        });
        emailDelivered = mailRes.ok;
      } catch {
        emailDelivered = false;
      }
    }

    res.status(200).json({
      ok: true,
      submissionId,
      emailDelivered,
      message: emailDelivered
        ? `Message received (${submissionId}) and notification email sent.`
        : `Message verified and logged (${submissionId}). Add RESEND_API_KEY and CONTACT_TO_EMAIL in Secrets to enable automated email delivery.`,
    });
  });

  // Accepts both Canestep relay payloads and the exact JSON emitted by ESP32 handleData()
  app.post("/api/esp32/telemetry", (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      res.status(400).json({ error: "Expected a JSON object payload." });
      return;
    }

    const record = body as Record<string, unknown>;

    const rawDistanceInput = record.distance ?? record.distanceCm ?? record.ultrasonicCm ?? record.ultrasonic;
    const rawDistNum = toFiniteNumber(rawDistanceInput, -10, 2000);
    const noEcho = rawDistNum !== null && rawDistNum < 0;
    const distanceCm = rawDistNum === null || rawDistNum < 0 ? null : rawDistNum;

    const rawWaterBool = toBoolean(record.raining ?? record.waterDetected ?? record.water ?? record.raindrop);
    const waterRaw = toFiniteNumber(record.rain ?? record.waterRaw ?? record.rainRaw ?? record.moisture, 0, 4095);
    const waterDetected = rawWaterBool !== null ? rawWaterBool : waterRaw !== null ? waterRaw < RAIN_WET_THRESHOLD : false;

    const pitch = toFiniteNumber(record.pitch ?? record.gyPitch, -180, 180);
    const roll = toFiniteNumber(record.roll ?? record.gyRoll, -180, 180);

    if (distanceCm === null && !noEcho && rawWaterBool === null && waterRaw === null && pitch === null && roll === null) {
      res.status(400).json({
        error: "Include at least one sensor field: distance/distanceCm, rain/raining, pitch, or roll.",
      });
      return;
    }

    const resolvedPitch = pitch ?? latestSample?.pitch ?? 0;
    const resolvedRoll = roll ?? latestSample?.roll ?? 0;
    const objectNear =
      toBoolean(record.object) ?? (distanceCm !== null && distanceCm > 0 && distanceCm <= MAX_DISTANCE_CM);
    const tilted =
      toBoolean(record.tilted) ??
      (Math.abs(resolvedPitch) > TILT_THRESHOLD_DEG || Math.abs(resolvedRoll) > TILT_THRESHOLD_DEG);
    const alarmActive = toBoolean(record.alarm) ?? (objectNear || tilted || waterDetected);
    const muted = toBoolean(record.muted) ?? false;
    const buzzerOn = toBoolean(record.buzzer) ?? (alarmActive && !muted);
    const muteRemaining = toFiniteNumber(record.muteRemaining, 0, 3600) ?? 0;

    latestSample = {
      distanceCm,
      noEcho,
      objectNear,
      waterDetected,
      waterRaw,
      pitch: resolvedPitch,
      roll: resolvedRoll,
      tilted,
      alarmActive,
      buzzerOn,
      muted,
      muteRemaining: Math.round(muteRemaining),
      deviceId: sanitizeDeviceId(record.deviceId),
      receivedAt: Date.now(),
    };
    packetCount += 1;

    broadcastTelemetry();
    res.status(200).json({ ok: true, packetCount });
  });

  app.get("/api/esp32/telemetry", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(buildTelemetryResponse());
  });

  app.get("/api/esp32/stream", (req, res) => {
    if (sseClients.size >= MAX_SSE_CLIENTS) {
      res.status(503).json({ error: "Too many active telemetry streams." });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(`data: ${JSON.stringify(buildTelemetryResponse())}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 15000);

    req.on("close", () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (req, res) => {
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        const statusCode = KNOWN_SPA_PATHS.has(req.path) ? 200 : 404;
        res.status(statusCode).sendFile(indexPath);
      } else {
        res.status(404).send("Application build not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Canestep server running on port ${PORT}`);
  });
}

void startServer();
