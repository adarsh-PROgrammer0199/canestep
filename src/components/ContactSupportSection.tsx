import * as React from "react";
import { Mail, RefreshCw, ShieldCheck, Volume2, Send } from "lucide-react";
import { trackConversion } from "../utils/analytics";

interface ContactSupportSectionProps {
  onSpeak: (text: string) => void;
}

const TOPICS = [
  "Cane Fit & Sizing",
  "ESP32 Wi-Fi Setup",
  "Caregiver Support",
  "General Question",
] as const;

export function ContactSupportSection({ onSpeak }: ContactSupportSectionProps) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [topic, setTopic] = React.useState<string>(TOPICS[0]);
  const [message, setMessage] = React.useState("");
  const [website, setWebsite] = React.useState(""); // Honeypot field

  const [captchaPrompt, setCaptchaPrompt] = React.useState<string>("Loading security check...");
  const [captchaToken, setCaptchaToken] = React.useState<string>("");
  const [captchaAnswer, setCaptchaAnswer] = React.useState<string>("");

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const loadCaptcha = React.useCallback(async () => {
    try {
      const res = await fetch("/api/contact/captcha", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load CAPTCHA");
      const data = (await res.json()) as { prompt: string; token: string };
      setCaptchaPrompt(data.prompt);
      setCaptchaToken(data.token);
      setCaptchaAnswer("");
    } catch {
      setCaptchaPrompt("Security check unavailable — refresh to retry.");
      setCaptchaToken("");
    }
  }, []);

  React.useEffect(() => {
    void loadCaptcha();
  }, [loadCaptcha]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!captchaToken) {
      setErrorMsg("Please refresh the security check question before sending.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          topic,
          message,
          website,
          captchaToken,
          captchaAnswer: Number(captchaAnswer),
        }),
      });
      const payload = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !payload.ok) {
        setErrorMsg(payload.error || "Unable to send your message right now.");
        void loadCaptcha();
        return;
      }

      const confirmation = payload.message || "Your inquiry has been received.";
      setSuccessMsg(confirmation);
      trackConversion("contact_form_submitted", { topic });
      onSpeak(confirmation);
      setName("");
      setEmail("");
      setMessage("");
      void loadCaptcha();
    } catch {
      setErrorMsg("Network error sending message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="py-16 px-4 sm:px-8 border-t"
      style={{ borderColor: "var(--cs-border)" }}
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Support Overview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--cs-accent)" }}>
            <Mail className="w-4 h-4" aria-hidden="true" />
            Caregiver &amp; Mobility Support
          </div>
          <h2
            id="contact-heading"
            className="font-display italic font-normal leading-tight text-balance"
            style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)", color: "var(--cs-ink)" }}
          >
            Questions about cane fit or ESP32 Wi-Fi?
          </h2>
          <p className="text-base leading-relaxed" style={{ color: "var(--cs-soft)" }}>
            Send a message directly to the Canestep team. Protected with an accessible arithmetic CAPTCHA so blind and
            low-vision users can verify submissions without visual image puzzles.
          </p>

          <button
            type="button"
            onClick={() =>
              onSpeak(
                `Contact Canestep support. Fill in your name, email, topic, and message, then answer the security question: ${captchaPrompt}`
              )
            }
            className="cs-btn-secondary !min-h-[44px] !py-2 !px-4 text-sm"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            Speak form guide
          </button>
        </div>

        {/* Right: Accessible Contact Form with CAPTCHA Spam Protection */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border p-6 sm:p-8 space-y-5"
            style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-border)" }}
            noValidate
          >
            {/* Invisible honeypot spam trap */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-website">Leave empty</label>
              <input
                id="contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-sm font-semibold mb-1.5" style={{ color: "var(--cs-ink)" }}>
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Margaret Alvarez"
                  className="w-full px-4 py-3 min-h-[48px] rounded-xl border text-sm"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-ink)" }}
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-sm font-semibold mb-1.5" style={{ color: "var(--cs-ink)" }}>
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 min-h-[48px] rounded-xl border text-sm"
                  style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-ink)" }}
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-topic" className="block text-sm font-semibold mb-1.5" style={{ color: "var(--cs-ink)" }}>
                Topic
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-4 py-3 min-h-[48px] rounded-xl border text-sm"
                style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-ink)" }}
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-sm font-semibold mb-1.5" style={{ color: "var(--cs-ink)" }}>
                Message
              </label>
              <textarea
                id="contact-message"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className="w-full px-4 py-3 rounded-xl border text-sm"
                style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)", color: "var(--cs-ink)" }}
              />
            </div>

            {/* Accessible Signed CAPTCHA Challenge */}
            <div
              className="rounded-xl border p-4 space-y-3"
              style={{ backgroundColor: "var(--cs-bg)", borderColor: "var(--cs-border)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--cs-accent)" }}>
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  Spam Protection Check
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSpeak(captchaPrompt)}
                    className="text-xs underline underline-offset-4 cursor-pointer"
                    style={{ color: "var(--cs-soft)" }}
                  >
                    Speak question
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadCaptcha()}
                    aria-label="New security question"
                    className="inline-flex items-center gap-1 text-xs underline underline-offset-4 cursor-pointer"
                    style={{ color: "var(--cs-accent)" }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    New question
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <label htmlFor="contact-captcha" className="text-sm font-semibold flex-1" style={{ color: "var(--cs-ink)" }}>
                  {captchaPrompt}
                </label>
                <input
                  id="contact-captcha"
                  type="number"
                  inputMode="numeric"
                  required
                  value={captchaAnswer}
                  onChange={(e) => setCaptchaAnswer(e.target.value)}
                  placeholder="Answer"
                  className="w-full sm:w-32 px-4 py-2.5 min-h-[44px] rounded-xl border text-sm font-mono-tabular"
                  style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-border)", color: "var(--cs-ink)" }}
                />
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border px-4 py-3 text-sm font-medium"
                style={{ borderColor: "var(--cs-accent)", color: "var(--cs-accent)", backgroundColor: "var(--cs-bg)" }}
              >
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="rounded-xl border px-4 py-3 text-sm font-medium"
                style={{ borderColor: "var(--cs-accent)", color: "var(--cs-ink)", backgroundColor: "var(--cs-bg)" }}
              >
                {successMsg}
              </div>
            )}

            <button type="submit" disabled={submitting} className="cs-btn-primary w-full sm:w-auto">
              <Send className="w-4 h-4" aria-hidden="true" />
              {submitting ? "Sending..." : "Send Message"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
