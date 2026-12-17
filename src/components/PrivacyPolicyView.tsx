import { ArrowLeft, Volume2, ShieldCheck } from "lucide-react";
import type { CookieConsentChoice } from "../utils/analytics";

interface PrivacyPolicyViewProps {
  consent: CookieConsentChoice;
  onChangeConsent: (choice: "accepted" | "essential") => void;
  onGoHome: () => void;
  onSpeak: (text: string) => void;
}

export function PrivacyPolicyView({ consent, onChangeConsent, onGoHome, onSpeak }: PrivacyPolicyViewProps) {
  const gaConfigured = Boolean((import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim());

  const summarySpeech =
    "Canestep Privacy Policy. Your contrast, text scale, and cookie choices stay in your browser. Area map coordinates are used only to center your walking map. ESP32 sensor packets are processed live without selling personal data.";

  return (
    <section
      aria-labelledby="privacy-heading"
      className="py-16 px-4 sm:px-8 max-w-4xl mx-auto space-y-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button type="button" onClick={onGoHome} className="cs-btn-secondary !min-h-[44px] !py-2 !px-4 text-sm">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Canestep
        </button>

        <button type="button" onClick={() => onSpeak(summarySpeech)} className="cs-btn-primary !min-h-[44px] !py-2 !px-4 text-sm">
          <Volume2 className="w-4 h-4" aria-hidden="true" />
          Speak policy
        </button>
      </div>

      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--cs-accent)" }}>
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          Privacy &amp; Cookie Policy
        </div>
        <h1
          id="privacy-heading"
          className="font-display italic font-normal leading-tight"
          style={{ fontSize: "clamp(2rem, 4vw, 3rem)", color: "var(--cs-ink)" }}
        >
          Clear privacy for every walk.
        </h1>
        <p className="text-base leading-relaxed" style={{ color: "var(--cs-soft)" }}>
          Last updated December 2026. Canestep is designed so older adults, blind walkers, and caregivers control what
          is shared on this site.
        </p>
      </header>

      <div className="space-y-6">
        <article
          className="rounded-2xl border p-6 space-y-2"
          style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-border)" }}
        >
          <h2 className="font-display italic text-xl" style={{ color: "var(--cs-ink)" }}>
            1. Location &amp; Map Area Data
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--cs-soft)" }}>
            Device GPS or approximate network coordinates are requested solely to center the Area Map around your
            immediate surroundings (or default cleanly to DAV ground nearby). Coordinates are never sold or used for
            advertising profiles.
          </p>
        </article>

        <article
          className="rounded-2xl border p-6 space-y-2"
          style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-border)" }}
        >
          <h2 className="font-display italic text-xl" style={{ color: "var(--cs-ink)" }}>
            2. Live ESP32 Cane Sensor Telemetry
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--cs-soft)" }}>
            Ultrasonic distance, raindrop moisture readings, and MPU GY-521 pitch and roll values flow directly over your
            chosen Wi-Fi connection so you can monitor obstacles and balance in real time.
          </p>
        </article>

        <article
          className="rounded-2xl border p-6 space-y-4"
          style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-border)" }}
        >
          <h2 className="font-display italic text-xl" style={{ color: "var(--cs-ink)" }}>
            3. Cookies &amp; Google Analytics 4
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--cs-soft)" }}>
            Essential browser storage remembers your contrast mode, text magnification, and cookie choice. Optional
            analytics tracking {gaConfigured ? "(GA4 active when accepted)" : "(awaiting GA4 Measurement ID)"} runs
            only when you choose <strong>Accept Analytics</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onChangeConsent("essential")}
              className={consent === "essential" ? "cs-btn-primary !min-h-[44px] !py-2 !px-4 text-sm" : "cs-btn-secondary !min-h-[44px] !py-2 !px-4 text-sm"}
            >
              Essential Only {consent === "essential" ? "(Active)" : ""}
            </button>
            <button
              type="button"
              onClick={() => onChangeConsent("accepted")}
              className={consent === "accepted" ? "cs-btn-primary !min-h-[44px] !py-2 !px-4 text-sm" : "cs-btn-secondary !min-h-[44px] !py-2 !px-4 text-sm"}
            >
              Accept Analytics {consent === "accepted" ? "(Active)" : ""}
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
