import { Shield, Volume2 } from "lucide-react";
import type { CookieConsentChoice } from "../utils/analytics";

interface CookieConsentBannerProps {
  consent: CookieConsentChoice;
  onAcceptAll: () => void;
  onEssentialOnly: () => void;
  onOpenPrivacy: () => void;
  onSpeak: (text: string) => void;
}

export function CookieConsentBanner({
  consent,
  onAcceptAll,
  onEssentialOnly,
  onOpenPrivacy,
  onSpeak,
}: CookieConsentBannerProps) {
  if (consent !== null) {
    return null;
  }

  return (
    <aside
      role="dialog"
      aria-label="Cookie and analytics preferences"
      className="fixed bottom-4 left-4 right-4 z-40 max-w-4xl mx-auto rounded-2xl border p-5 sm:p-6 shadow-2xl"
      style={{
        backgroundColor: "var(--cs-surface)",
        borderColor: "var(--cs-accent)",
        color: "var(--cs-ink)",
      }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 mt-0.5 shrink-0" style={{ color: "var(--cs-accent)" }} aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-bold" style={{ color: "var(--cs-ink)" }}>
              Privacy &amp; Cookie Preferences
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--cs-soft)" }}>
              Canestep uses essential local storage to remember your contrast and text-size choices. Optional Google
              Analytics 4 only loads if you accept analytics cookies.{" "}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="underline underline-offset-4 font-semibold cursor-pointer"
                style={{ color: "var(--cs-accent)" }}
              >
                Read Privacy Policy
              </button>
              .
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              onSpeak(
                "Privacy and cookie preferences. Essential settings stay on your device. Choose Accept Analytics or Essential Only."
              )
            }
            aria-label="Read cookie notice aloud"
            className="cs-btn-secondary !min-h-[44px] !py-2 !px-3 text-xs"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            Listen
          </button>
          <button
            type="button"
            onClick={onEssentialOnly}
            className="cs-btn-secondary !min-h-[44px] !py-2 !px-4 text-sm"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={onAcceptAll}
            className="cs-btn-primary !min-h-[44px] !py-2 !px-4 text-sm"
          >
            Accept Analytics
          </button>
        </div>
      </div>
    </aside>
  );
}
