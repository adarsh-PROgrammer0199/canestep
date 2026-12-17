import { Volume2, VolumeX, Type, Eye, Sparkles } from "lucide-react";

export type TextScaleOption = 1 | 1.15 | 1.3;
export type ContrastMode = "midnight" | "high";

interface AccessibilityBarProps {
  isSpeaking: boolean;
  onToggleSpeakAll: () => void;
  textScale: TextScaleOption;
  onChangeTextScale: (scale: TextScaleOption) => void;
  contrastMode: ContrastMode;
  onToggleContrast: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
}

export function AccessibilityBar({
  isSpeaking,
  onToggleSpeakAll,
  textScale,
  onChangeTextScale,
  contrastMode,
  onToggleContrast,
  reducedMotion,
  onToggleReducedMotion,
}: AccessibilityBarProps) {
  return (
    <aside
      aria-label="Reading and vision controls"
      className="border-y px-4 sm:px-8 py-4"
      style={{
        backgroundColor: "var(--cs-surface)",
        borderColor: "var(--cs-border)",
      }}
    >
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onToggleSpeakAll}
          aria-pressed={isSpeaking}
          className={isSpeaking ? "cs-btn-secondary" : "cs-btn-primary"}
        >
          {isSpeaking ? (
            <>
              <VolumeX className="w-4 h-4" aria-hidden="true" />
              Stop voice guide
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              Listen to page
            </>
          )}
        </button>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: "var(--cs-muted)" }}>
              <Type className="w-4 h-4" aria-hidden="true" />
              Text size
            </span>
            <div
              className="inline-flex rounded-xl p-1 border gap-1"
              style={{ borderColor: "var(--cs-border)", backgroundColor: "var(--cs-bg)" }}
              role="group"
              aria-label="Text size"
            >
              {(
                [
                  { value: 1, label: "A", title: "Standard text size" },
                  { value: 1.15, label: "A+", title: "Large text size" },
                  { value: 1.3, label: "A++", title: "Extra large text size" },
                ] as const
              ).map((opt) => {
                const active = textScale === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => onChangeTextScale(opt.value)}
                    aria-pressed={active}
                    aria-label={opt.title}
                    className="px-3 py-2 min-h-[40px] min-w-[44px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: active ? "var(--cs-accent)" : "transparent",
                      color: active ? "var(--cs-accent-ink)" : "var(--cs-soft)",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleContrast}
            aria-pressed={contrastMode === "high"}
            className="cs-btn-secondary"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            {contrastMode === "high" ? "High contrast on" : "High contrast"}
          </button>

          <button
            type="button"
            onClick={onToggleReducedMotion}
            aria-pressed={reducedMotion}
            className="cs-btn-secondary"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {reducedMotion ? "Calm static" : "Smooth motion"}
          </button>
        </div>
      </div>
    </aside>
  );
}
