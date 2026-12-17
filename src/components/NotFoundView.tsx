import { ArrowLeft, Compass, Volume2 } from "lucide-react";

interface NotFoundViewProps {
  pathname: string;
  onGoHome: () => void;
  onSpeak: (text: string) => void;
}

export function NotFoundView({ pathname, onGoHome, onSpeak }: NotFoundViewProps) {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="py-20 px-4 sm:px-8 max-w-3xl mx-auto text-center space-y-6"
    >
      <div
        className="w-16 h-16 rounded-2xl border mx-auto flex items-center justify-center"
        style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-accent)", color: "var(--cs-accent)" }}
      >
        <Compass className="w-8 h-8" aria-hidden="true" />
      </div>

      <p className="font-mono-tabular text-sm font-bold uppercase tracking-widest" style={{ color: "var(--cs-accent)" }}>
        Error 404 · Path Not Found
      </p>

      <h1
        id="not-found-heading"
        className="font-display italic font-normal leading-tight"
        style={{ fontSize: "clamp(2.25rem, 4.5vw, 3.5rem)", color: "var(--cs-ink)" }}
      >
        Let us guide you back to clear ground.
      </h1>

      <p className="text-base sm:text-lg leading-relaxed max-w-xl mx-auto" style={{ color: "var(--cs-soft)" }}>
        The page <code className="font-mono-tabular">{pathname}</code> could not be found on Canestep. Return to the
        home guide to view your area map, live ESP32 cane telemetry, or contact support.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <button type="button" onClick={onGoHome} className="cs-btn-primary">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Return to Canestep Home
        </button>

        <button
          type="button"
          onClick={() =>
            onSpeak(
              "Page not found, error 404. Use the Return to Canestep Home button to go back to your map and live cane sensors."
            )
          }
          className="cs-btn-secondary"
        >
          <Volume2 className="w-4 h-4" aria-hidden="true" />
          Speak this message
        </button>
      </div>
    </section>
  );
}
