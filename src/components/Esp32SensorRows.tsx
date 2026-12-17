import * as React from "react";
import { motion } from "motion/react";
import {
  Radar,
  Droplets,
  ShieldCheck,
  Compass,
  Wifi,
  WifiOff,
  Volume2,
  VolumeX,
  Bell,
  Pause,
  Play,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from "lucide-react";
import { trackConversion } from "../utils/analytics";

interface Esp32SensorRowsProps {
  onSpeak: (text: string) => void;
  reducedMotion: boolean;
}

interface TelemetrySample {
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

interface TelemetryApiResponse {
  connected: boolean;
  stale: boolean;
  ageMs: number | null;
  packetCount: number;
  sample: TelemetrySample | null;
}

type SourceMode = "relay" | "direct";

// Thresholds matching your ESP32 sketch
const MAX_DISTANCE_CM = 55.0;
const TILT_THRESHOLD_DEG = 45.0;
const RAIN_WET_THRESHOLD = 1500;

function parseDirectEsp32Payload(data: unknown): TelemetrySample | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const record = data as Record<string, unknown>;

  const rawDist = record.distance ?? record.distanceCm ?? record.ultrasonicCm ?? record.ultrasonic;
  const distNum = typeof rawDist === "number" ? rawDist : typeof rawDist === "string" ? Number(rawDist) : NaN;
  const noEcho = Number.isFinite(distNum) && distNum < 0;
  const distanceCm = Number.isFinite(distNum) && distNum >= 0 ? Math.min(2000, distNum) : null;

  const rawWater = record.raining ?? record.waterDetected ?? record.water ?? record.raindrop;
  let waterDetected = false;
  if (typeof rawWater === "boolean") {
    waterDetected = rawWater;
  } else if (typeof rawWater === "number") {
    waterDetected = rawWater !== 0;
  } else if (typeof rawWater === "string") {
    const norm = rawWater.trim().toLowerCase();
    waterDetected = norm === "true" || norm === "1" || norm === "wet";
  }

  const rawAnalog = record.rain ?? record.waterRaw ?? record.rainRaw ?? record.moisture;
  const analogNum = typeof rawAnalog === "number" ? rawAnalog : typeof rawAnalog === "string" ? Number(rawAnalog) : NaN;
  const waterRaw = Number.isFinite(analogNum) ? Math.min(4095, Math.max(0, analogNum)) : null;

  if (rawWater === undefined && waterRaw !== null) {
    waterDetected = waterRaw < RAIN_WET_THRESHOLD;
  }

  const pitchNum = Number(record.pitch ?? record.gyPitch ?? 0);
  const rollNum = Number(record.roll ?? record.gyRoll ?? 0);
  const pitch = Number.isFinite(pitchNum) ? Math.min(180, Math.max(-180, pitchNum)) : 0;
  const roll = Number.isFinite(rollNum) ? Math.min(180, Math.max(-180, rollNum)) : 0;

  const objectNear =
    typeof record.object === "boolean"
      ? record.object
      : distanceCm !== null && distanceCm > 0 && distanceCm <= MAX_DISTANCE_CM;
  const tilted =
    typeof record.tilted === "boolean"
      ? record.tilted
      : Math.abs(pitch) > TILT_THRESHOLD_DEG || Math.abs(roll) > TILT_THRESHOLD_DEG;
  const alarmActive = typeof record.alarm === "boolean" ? record.alarm : objectNear || tilted || waterDetected;
  const muted = typeof record.muted === "boolean" ? record.muted : false;
  const buzzerOn = typeof record.buzzer === "boolean" ? record.buzzer : alarmActive && !muted;
  const muteRemNum = Number(record.muteRemaining ?? 0);

  return {
    distanceCm,
    noEcho,
    objectNear,
    waterDetected,
    waterRaw,
    pitch,
    roll,
    tilted,
    alarmActive,
    buzzerOn,
    muted,
    muteRemaining: Number.isFinite(muteRemNum) ? Math.max(0, Math.round(muteRemNum)) : 0,
    deviceId: typeof record.deviceId === "string" ? record.deviceId.slice(0, 40) : "ESP32_SENSOR",
    receivedAt: Date.now(),
  };
}

export function Esp32SensorRows({ onSpeak, reducedMotion }: Esp32SensorRowsProps) {
  const [telemetry, setTelemetry] = React.useState<TelemetryApiResponse>({
    connected: false,
    stale: false,
    ageMs: null,
    packetCount: 0,
    sample: null,
  });
  const [paused, setPaused] = React.useState(false);
  const [sourceMode, setSourceMode] = React.useState<SourceMode>("direct");
  const [directUrl, setDirectUrl] = React.useState("http://192.168.4.1/");
  const [directError, setDirectError] = React.useState<string | null>(null);
  const [showSetup, setShowSetup] = React.useState(false);
  const [copiedEndpoint, setCopiedEndpoint] = React.useState(false);
  const [copiedSnippet, setCopiedSnippet] = React.useState(false);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const relayPostUrl = `${origin}/api/esp32/telemetry`;
  const isHttpsOrigin = typeof window !== "undefined" && window.location.protocol === "https:";

  // Continuous fetching: Direct http://192.168.4.1/data (every 500ms) or Server Wi-Fi Relay (SSE + poll)
  React.useEffect(() => {
    if (paused) return;

    if (sourceMode === "relay") {
      setDirectError(null);
      let cancelled = false;
      let eventSource: EventSource | null = null;
      let pollTimer: number | null = null;

      const fetchSnapshot = async () => {
        try {
          const res = await fetch("/api/esp32/telemetry", { cache: "no-store" });
          if (!res.ok || cancelled) return;
          const payload = (await res.json()) as TelemetryApiResponse;
          if (!cancelled) {
            setTelemetry(payload);
          }
        } catch {
          // Keep last known snapshot cleanly
        }
      };

      void fetchSnapshot();

      if (typeof EventSource !== "undefined") {
        eventSource = new EventSource("/api/esp32/stream");
        eventSource.onmessage = (event) => {
          if (cancelled) return;
          try {
            const payload = JSON.parse(event.data) as TelemetryApiResponse;
            setTelemetry(payload);
          } catch {
            // Ignore malformed SSE packet
          }
        };
      }

      pollTimer = window.setInterval(() => {
        void fetchSnapshot();
      }, 1000);

      return () => {
        cancelled = true;
        if (eventSource) eventSource.close();
        if (pollTimer !== null) window.clearInterval(pollTimer);
      };
    }

    // Direct ESP32 SoftAP polling: root URL http://192.168.4.1/ automatically resolves to /data JSON
    let cancelled = false;
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(directUrl.trim());
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        setDirectError("Enter a valid http:// or https:// ESP32 URL.");
        return;
      }
    } catch {
      setDirectError("Enter a valid ESP32 Wi-Fi URL (for example http://192.168.4.1/).");
      return;
    }

    const fetchEndpointUrl =
      parsedUrl.pathname === "/" || parsedUrl.pathname === ""
        ? new URL("/data", parsedUrl).toString()
        : parsedUrl.toString();

    setDirectError(null);

    const pollDirect = async () => {
      try {
        const res = await fetch(fetchEndpointUrl, { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = (await res.json()) as unknown;
        const sample = parseDirectEsp32Payload(json);
        if (!sample) {
          throw new Error("Unexpected JSON shape");
        }
        if (!cancelled) {
          setDirectError(null);
          setTelemetry((prev) => ({
            connected: true,
            stale: false,
            ageMs: 0,
            packetCount: prev.packetCount + 1,
            sample,
          }));
        }
      } catch {
        if (!cancelled) {
          setDirectError(
            isHttpsOrigin
              ? "Waiting on http://192.168.4.1/ (/data) — browsers block HTTP local Wi-Fi fetches from an HTTPS tab unless opened locally over HTTP, or use Hosted Wi-Fi Relay mode."
              : "Cannot reach ESP32 at " +
                  fetchEndpointUrl +
                  ". Connect to Wi-Fi 'ESP32_SENSOR' (pass: 12345678) and add Access-Control-Allow-Origin: * in handleData()."
          );
          setTelemetry((prev) => ({
            ...prev,
            connected: false,
            stale: prev.sample !== null,
          }));
        }
      }
    };

    void pollDirect();
    const timer = window.setInterval(() => {
      void pollDirect();
    }, 500);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [paused, sourceMode, directUrl, isHttpsOrigin]);

  const sample = telemetry.sample;
  const hasData = sample !== null;
  const isLive = telemetry.connected && !paused;

  // Row 1 derived state: Ultrasonic distance (ESP32 threshold <= 55.0 cm)
  const distanceCm = sample?.distanceCm ?? null;
  const noEcho = sample?.noEcho ?? false;
  const objectNear = sample?.objectNear ?? false;
  const distanceLabel = !hasData
    ? "Waiting for ESP32"
    : noEcho
      ? "No Echo"
      : objectNear
        ? "Object Detected (<= 55 cm)"
        : distanceCm !== null && distanceCm <= 120
          ? "Caution Ahead"
          : "Clear Path";
  const distancePercent =
    distanceCm === null || noEcho
      ? 0
      : Math.min(100, Math.max(4, Math.round(((250 - Math.min(250, distanceCm)) / 250) * 100)));

  // Row 2 derived state: Raindrop sensor (ESP32 threshold < 1500)
  const waterDetected = sample?.waterDetected ?? false;
  const waterStatusText = !hasData ? "Waiting for ESP32" : waterDetected ? "Water Sensed" : "Dry Surface";

  // Row 3 derived state: MPU GY-521 Pitch & Roll (ESP32 threshold > 45 deg)
  const pitch = sample?.pitch ?? 0;
  const roll = sample?.roll ?? 0;
  const tilted = sample?.tilted ?? false;
  const maxTilt = Math.max(Math.abs(pitch), Math.abs(roll));
  const orientationStatus = !hasData
    ? "Waiting for ESP32"
    : tilted
      ? "Tilt Warning (> 45°)"
      : maxTilt >= 20
        ? "Noticeable Tilt"
        : "Normal Upright";

  const handleSpeakReadings = () => {
    trackConversion("speak_readings", { live: isLive });
    if (!hasData) {
      onSpeak(
        "Waiting for ESP32_SENSOR Wi-Fi data. Connect to ESP32_SENSOR or send telemetry packets for ultrasonic distance, raindrop water detection, and GY-521 pitch and roll."
      );
      return;
    }

    const distPhrase = noEcho || distanceCm === null
      ? "Row 1, Object distance: no ultrasonic echo detected."
      : `Row 1, Object distance: ${distanceCm.toFixed(1)} centimeters, ${distanceLabel}.`;
    const waterPhrase = `Row 2, Surface under cane: ${waterDetected ? "Water sensed by raindrop sensor." : "Dry surface, no water sensed."}`;
    const mpuPhrase = `Row 3, MPU GY-521 orientation: pitch ${pitch.toFixed(1)} degrees, roll ${roll.toFixed(1)} degrees, ${orientationStatus}.`;
    const mutePhrase = sample?.muted ? ` Buzzer muted for ${sample.muteRemaining} seconds.` : "";

    onSpeak(`${distPhrase} ${waterPhrase} ${mpuPhrase}${mutePhrase}`);
  };

  const esp32CorsFix = `// Add these two lines inside handleData() right before server.send(...):
server.sendHeader("Access-Control-Allow-Origin", "*");
server.send(200, "application/json", json);

// Optional: to also push from home Wi-Fi (STA+AP) to this hosted page:
// POST JSON to ${relayPostUrl} using HTTPClient`;

  const copyText = async (text: string, which: "endpoint" | "snippet") => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "endpoint") {
        setCopiedEndpoint(true);
        window.setTimeout(() => setCopiedEndpoint(false), 1800);
      } else {
        setCopiedSnippet(true);
        window.setTimeout(() => setCopiedSnippet(false), 1800);
      }
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <section
      id="live-sensors"
      aria-labelledby="live-sensors-heading"
      className="py-16 px-4 sm:px-8 border-t"
      style={{ borderColor: "var(--cs-border)" }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold" style={{ color: "var(--cs-accent)" }}>
              ESP32_SENSOR · Live Wi-Fi Telemetry (500 ms)
            </p>
            <h2
              id="live-sensors-heading"
              className="font-display italic font-normal leading-tight mt-2 text-balance"
              style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.75rem)", color: "var(--cs-ink)" }}
            >
              Live cane sensors over Wi-Fi.
            </h2>
            <p className="text-base mt-3 leading-relaxed" style={{ color: "var(--cs-soft)" }}>
              Synced to your ESP32 sketch: HC-SR04 obstacle detection (≤ 55 cm), raindrop sensing below threshold 1500,
              and GY-521 pitch &amp; roll tilt monitoring (&gt; 45°).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl border text-sm font-semibold"
              style={{
                backgroundColor: "var(--cs-surface)",
                borderColor: isLive ? "var(--cs-accent)" : "var(--cs-border)",
                color: isLive ? "var(--cs-accent)" : "var(--cs-soft)",
              }}
              aria-live="polite"
            >
              {isLive ? (
                <Wifi className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {paused
                  ? "Stream paused"
                  : isLive
                    ? `Live · ${telemetry.packetCount} updates`
                    : telemetry.stale
                      ? "Signal stale"
                      : "Waiting for ESP32"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="cs-btn-secondary"
              aria-pressed={paused}
            >
              {paused ? <Play className="w-4 h-4" aria-hidden="true" /> : <Pause className="w-4 h-4" aria-hidden="true" />}
              {paused ? "Resume" : "Pause"}
            </button>

            <button type="button" onClick={handleSpeakReadings} className="cs-btn-primary">
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              Speak readings
            </button>
          </div>
        </div>

        {/* Three Continuous Live Telemetry Rows */}
        <div className="space-y-4">
          {/* ROW 1: Ultrasonic Sensor Distance */}
          <article
            className="rounded-2xl border p-6 sm:p-8 transition-colors"
            style={{
              backgroundColor: "var(--cs-surface)",
              borderColor: hasData && objectNear ? "var(--cs-accent)" : "var(--cs-border)",
            }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-accent)" }}
                >
                  <Radar className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <span className="font-mono-tabular text-xs font-bold uppercase tracking-wider" style={{ color: "var(--cs-accent)" }}>
                    Row 01 · Ultrasonic (GPIO 5 / 18)
                  </span>
                  <h3 className="font-display italic text-2xl mt-1" style={{ color: "var(--cs-ink)" }}>
                    Object Distance
                  </h3>
                  <p className="text-sm mt-1" style={{ color: "var(--cs-soft)" }}>
                    Triggers warning buzzer when an obstacle is within 55.0 cm.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono-tabular" style={{ color: "var(--cs-muted)" }}>
                  <span>0 cm (Alert &le; 55)</span>
                  <span>250 cm (Clear)</span>
                </div>
                <div
                  className="w-full h-3 rounded-lg overflow-hidden border"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)" }}
                  role="progressbar"
                  aria-label="Object proximity"
                  aria-valuemin={0}
                  aria-valuemax={250}
                  aria-valuenow={distanceCm !== null ? Math.round(distanceCm) : 0}
                >
                  <motion.div
                    className="h-full rounded-r-md"
                    style={{ backgroundColor: "var(--cs-accent)" }}
                    initial={false}
                    animate={{ width: `${distancePercent}%` }}
                    transition={reducedMotion ? { duration: 0 } : { duration: 0.25, ease: "easeOut" }}
                  />
                </div>
              </div>

              <div className="lg:col-span-3 flex flex-row lg:flex-col lg:items-end justify-between gap-2">
                <div className="font-mono-tabular text-3xl sm:text-4xl font-bold" style={{ color: "var(--cs-ink)" }}>
                  {!hasData ? "-- cm" : noEcho || distanceCm === null ? "No Echo" : `${distanceCm.toFixed(1)} cm`}
                </div>
                <span
                  className="inline-flex items-center px-3 py-1 rounded-lg border text-xs font-bold uppercase tracking-wide"
                  style={{
                    backgroundColor: hasData && objectNear ? "var(--cs-accent)" : "var(--cs-bg)",
                    borderColor: hasData && objectNear ? "var(--cs-accent)" : "var(--cs-border)",
                    color: hasData && objectNear ? "var(--cs-accent-ink)" : "var(--cs-soft)",
                  }}
                >
                  {distanceLabel}
                </span>
              </div>
            </div>
          </article>

          {/* ROW 2: Raindrop Water Sensor Under Cane */}
          <article
            className="rounded-2xl border p-6 sm:p-8 transition-colors"
            style={{
              backgroundColor: "var(--cs-surface)",
              borderColor: hasData && waterDetected ? "var(--cs-accent)" : "var(--cs-border)",
            }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-accent)" }}
                >
                  {waterDetected ? (
                    <Droplets className="w-6 h-6" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-6 h-6" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <span className="font-mono-tabular text-xs font-bold uppercase tracking-wider" style={{ color: "var(--cs-accent)" }}>
                    Row 02 · Raindrop Sensor (GPIO 34)
                  </span>
                  <h3 className="font-display italic text-2xl mt-1" style={{ color: "var(--cs-ink)" }}>
                    Water Under Cane
                  </h3>
                  <p className="text-sm mt-1" style={{ color: "var(--cs-soft)" }}>
                    Flags wet ground or puddles when analog value drops below 1500.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-4 flex items-center gap-4">
                <div
                  className="w-full rounded-xl border px-4 py-3 flex items-center justify-between"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)" }}
                >
                  <span className="text-sm font-medium" style={{ color: "var(--cs-soft)" }}>
                    Rain Analog Value
                  </span>
                  <span className="font-mono-tabular text-sm font-bold" style={{ color: "var(--cs-ink)" }}>
                    {sample?.waterRaw !== null && sample?.waterRaw !== undefined ? `${Math.round(sample.waterRaw)} / 4095` : "--"}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-3 flex flex-row lg:flex-col lg:items-end justify-between gap-2">
                <div
                  className="font-display italic text-2xl sm:text-3xl font-normal"
                  style={{ color: hasData && waterDetected ? "var(--cs-accent)" : "var(--cs-ink)" }}
                >
                  {waterStatusText}
                </div>
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold uppercase tracking-wide"
                  style={{
                    backgroundColor: waterDetected && hasData ? "var(--cs-accent)" : "var(--cs-bg)",
                    borderColor: waterDetected && hasData ? "var(--cs-accent)" : "var(--cs-border)",
                    color: waterDetected && hasData ? "var(--cs-accent-ink)" : "var(--cs-soft)",
                  }}
                >
                  {waterDetected && hasData ? (
                    <>
                      <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                      Slip Caution
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      {hasData ? "Dry Traction" : "Standby"}
                    </>
                  )}
                </span>
              </div>
            </div>
          </article>

          {/* ROW 3: MPU GY-521 Pitch & Roll */}
          <article
            className="rounded-2xl border p-6 sm:p-8 transition-colors"
            style={{
              backgroundColor: "var(--cs-surface)",
              borderColor: hasData && tilted ? "var(--cs-accent)" : "var(--cs-border)",
            }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-accent)" }}
                >
                  <Compass className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <span className="font-mono-tabular text-xs font-bold uppercase tracking-wider" style={{ color: "var(--cs-accent)" }}>
                    Row 03 · MPU GY-521 (I2C 21 / 22)
                  </span>
                  <h3 className="font-display italic text-2xl mt-1" style={{ color: "var(--cs-ink)" }}>
                    Pitch &amp; Roll
                  </h3>
                  <p className="text-sm mt-1" style={{ color: "var(--cs-soft)" }}>
                    Monitors cane tilt balance and triggers alert above &plusmn;45&deg;.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-4 grid grid-cols-2 gap-4">
                <div
                  className="rounded-xl border px-4 py-3"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)" }}
                >
                  <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--cs-muted)" }}>
                    Pitch
                  </div>
                  <div className="font-mono-tabular text-2xl font-bold mt-1" style={{ color: "var(--cs-ink)" }}>
                    {hasData ? `${pitch >= 0 ? "+" : ""}${pitch.toFixed(1)}°` : "--°"}
                  </div>
                </div>
                <div
                  className="rounded-xl border px-4 py-3"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)" }}
                >
                  <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--cs-muted)" }}>
                    Roll
                  </div>
                  <div className="font-mono-tabular text-2xl font-bold mt-1" style={{ color: "var(--cs-ink)" }}>
                    {hasData ? `${roll >= 0 ? "+" : ""}${roll.toFixed(1)}°` : "--°"}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-3 flex flex-row lg:flex-col lg:items-end justify-between gap-3">
                <div
                  className="w-32 h-10 rounded-xl border flex items-center justify-center overflow-hidden"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)" }}
                  aria-hidden="true"
                >
                  <motion.div
                    className="w-20 h-1.5 rounded-sm"
                    style={{ backgroundColor: "var(--cs-accent)" }}
                    initial={false}
                    animate={{
                      rotate: hasData ? Math.max(-45, Math.min(45, roll)) : 0,
                      y: hasData ? Math.max(-10, Math.min(10, pitch / 4)) : 0,
                    }}
                    transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: "easeOut" }}
                  />
                </div>
                <span
                  className="inline-flex items-center px-3 py-1 rounded-lg border text-xs font-bold uppercase tracking-wide"
                  style={{
                    backgroundColor: hasData && tilted ? "var(--cs-accent)" : "var(--cs-bg)",
                    borderColor: hasData && tilted ? "var(--cs-accent)" : "var(--cs-border)",
                    color: hasData && tilted ? "var(--cs-accent-ink)" : "var(--cs-soft)",
                  }}
                >
                  {orientationStatus}
                </span>
              </div>
            </div>
          </article>
        </div>

        {/* Hardware Alarm / Buzzer / Mute Strip (from GPIO 25 & 26) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
          <div
            className="rounded-xl border px-4 py-3 flex items-center justify-between"
            style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-border)" }}
          >
            <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--cs-muted)" }}>
              Alarm State
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold" style={{ color: sample?.alarmActive ? "var(--cs-accent)" : "var(--cs-ink)" }}>
              <Bell className="w-4 h-4" aria-hidden="true" />
              {!hasData ? "--" : sample.alarmActive ? "ACTIVE" : "NORMAL"}
            </span>
          </div>
          <div
            className="rounded-xl border px-4 py-3 flex items-center justify-between"
            style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-border)" }}
          >
            <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--cs-muted)" }}>
              Buzzer (GPIO 25)
            </span>
            <span className="font-mono-tabular text-sm font-bold" style={{ color: sample?.buzzerOn ? "var(--cs-accent)" : "var(--cs-ink)" }}>
              {!hasData ? "--" : sample.buzzerOn ? "ON (1000 Hz)" : "OFF"}
            </span>
          </div>
          <div
            className="rounded-xl border px-4 py-3 flex items-center justify-between"
            style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-border)" }}
          >
            <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--cs-muted)" }}>
              Mute Button (GPIO 26)
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-sm font-bold" style={{ color: sample?.muted ? "var(--cs-accent)" : "var(--cs-ink)" }}>
              <VolumeX className="w-4 h-4" aria-hidden="true" />
              {!hasData ? "--" : sample.muted ? `MUTED (${sample.muteRemaining}s)` : "OFF"}
            </span>
          </div>
        </div>

        {/* Connection Mode & Sketch Integration Bar */}
        <div
          className="mt-6 rounded-2xl border overflow-hidden"
          style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-border)" }}
        >
          <button
            type="button"
            onClick={() => setShowSetup((s) => !s)}
            aria-expanded={showSetup}
            className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:opacity-95"
          >
            <div>
              <span className="text-sm font-bold" style={{ color: "var(--cs-ink)" }}>
                Wi-Fi Connection Settings (ESP32_SENSOR / /data &amp; Server Relay)
              </span>
              <span className="block text-xs mt-0.5 font-mono-tabular" style={{ color: "var(--cs-muted)" }}>
                {sourceMode === "direct" ? `Polling ${directUrl}` : `Listening at POST ${relayPostUrl}`}
              </span>
            </div>
            {showSetup ? (
              <ChevronUp className="w-5 h-5 shrink-0" style={{ color: "var(--cs-accent)" }} aria-hidden="true" />
            ) : (
              <ChevronDown className="w-5 h-5 shrink-0" style={{ color: "var(--cs-accent)" }} aria-hidden="true" />
            )}
          </button>

          {showSetup && (
            <div className="px-6 pb-6 pt-4 border-t space-y-6" style={{ borderColor: "var(--cs-border)" }}>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSourceMode("direct")}
                  className={sourceMode === "direct" ? "cs-btn-primary !min-h-[44px] !py-2 !px-4 text-sm" : "cs-btn-secondary !min-h-[44px] !py-2 !px-4 text-sm"}
                >
                  Direct ESP32 SoftAP (192.168.4.1/data)
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode("relay")}
                  className={sourceMode === "relay" ? "cs-btn-primary !min-h-[44px] !py-2 !px-4 text-sm" : "cs-btn-secondary !min-h-[44px] !py-2 !px-4 text-sm"}
                >
                  Hosted Wi-Fi Server Relay
                </button>
              </div>

              {sourceMode === "direct" ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="direct-esp32-url" className="block text-sm font-medium" style={{ color: "var(--cs-soft)" }}>
                      ESP32 Local Website or /data Endpoint (Wi-Fi SSID: <span className="font-mono-tabular">ESP32_SENSOR</span> · Pass:{" "}
                      <span className="font-mono-tabular">12345678</span>)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        id="direct-esp32-url"
                        type="url"
                        value={directUrl}
                        onChange={(e) => setDirectUrl(e.target.value)}
                        placeholder="http://192.168.4.1/"
                        className="flex-1 px-4 py-3 min-h-[48px] rounded-xl border text-sm font-mono-tabular"
                        style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-ink)" }}
                      />
                      <a
                        href="http://192.168.4.1/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cs-btn-secondary !min-h-[48px] !py-2 !px-4 text-sm"
                      >
                        <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        Open 192.168.4.1
                      </a>
                    </div>
                    {directError && (
                      <p className="text-xs leading-relaxed" style={{ color: "var(--cs-accent)" }} role="alert">
                        {directError}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-4 mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--cs-soft)" }}>
                        1-Line Addition Needed in Your ESP32 handleData() for External Browser Access
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyText(esp32CorsFix, "snippet")}
                        className="cs-btn-secondary !min-h-[38px] !py-1.5 !px-3 text-xs"
                      >
                        {copiedSnippet ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                        {copiedSnippet ? "Copied" : "Copy snippet"}
                      </button>
                    </div>
                    <pre
                      className="p-4 rounded-xl border text-xs font-mono-tabular overflow-x-auto leading-relaxed"
                      style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-soft)" }}
                    >
                      <code>{esp32CorsFix}</code>
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm" style={{ color: "var(--cs-soft)" }}>
                    When your ESP32 has home Wi-Fi access (`WIFI_AP_STA`), POST your exact `handleData()` JSON payload to:
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <code
                      className="px-4 py-3 rounded-xl border text-xs sm:text-sm font-mono-tabular flex-1 min-w-[240px] break-all"
                      style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-accent)" }}
                    >
                      POST {relayPostUrl}
                    </code>
                    <button
                      type="button"
                      onClick={() => void copyText(relayPostUrl, "endpoint")}
                      className="cs-btn-secondary !min-h-[44px] !py-2 !px-4 text-sm"
                    >
                      {copiedEndpoint ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                      {copiedEndpoint ? "Copied" : "Copy URL"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
