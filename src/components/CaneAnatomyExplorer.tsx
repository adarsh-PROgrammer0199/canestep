import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Volume2, Radio } from "lucide-react";
import { playTactileCue, type TactileCueType } from "../utils/audioCue";

export interface CanePart {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  specValue: string;
  cueType: TactileCueType;
  cueLabel: string;
  pinTop: string;
  pinLeft: string;
}

const CANE_PARTS: CanePart[] = [
  {
    id: "grip",
    number: "01",
    title: "Ergonomic Palm Cradle",
    subtitle: "Sculpted cork-silicone offset handle",
    description:
      "Distributes body weight evenly across the palm rather than pinching arthritic fingers. Tactile orientation ridges confirm the cane faces forward.",
    specValue: "160 kg rated load · 108 mm contoured grip",
    cueType: "select",
    cueLabel: "Hear grip cue",
    pinTop: "13%",
    pinLeft: "57%",
  },
  {
    id: "haptic",
    number: "02",
    title: "Thumb-Rest Haptic Ring",
    subtitle: "Quiet vibration cues without alarms",
    description:
      "Positioned directly under the thumb pad. Distinct gentle tap patterns signal curb drop-offs or standing obstacles without loud street beeps.",
    specValue: "2-tap curb · 3-tap uneven tile",
    cueType: "curb",
    cueLabel: "Hear curb pulse",
    pinTop: "23%",
    pinLeft: "50%",
  },
  {
    id: "beacon",
    number: "03",
    title: "Warm Amber Path Strip",
    subtitle: "Low-glare 2700K walkway illumination",
    description:
      "Automatically illuminates two paces ahead at dusk, helping residual vision spot curbs while keeping you clearly visible to approaching traffic.",
    specValue: "18 hours · USB-C rechargeable",
    cueType: "beacon",
    cueLabel: "Hear beacon tone",
    pinTop: "61%",
    pinLeft: "50%",
  },
  {
    id: "shaft",
    number: "04",
    title: "Carbon-Fiber Support Shaft",
    subtitle: "Rigid weight-bearing balance",
    description:
      "Absorbs wrist impact on concrete while supporting steady weight transfer when rising from chairs or climbing steps.",
    specValue: "385 g · 10 height locks (76–99 cm)",
    cueType: "overhead",
    cueLabel: "Hear scan chime",
    pinTop: "42%",
    pinLeft: "50%",
  },
  {
    id: "tip",
    number: "05",
    title: "Pivoting All-Terrain Base",
    subtitle: "Self-standing high-traction tread",
    description:
      "Wide articulating rubber foot stays flat on sloped sidewalks and wet stone, transmitting crisp surface texture while standing upright beside chairs.",
    specValue: "58 mm tread · Wet-stone grip",
    cueType: "uneven",
    cueLabel: "Hear pavement tap",
    pinTop: "86%",
    pinLeft: "50%",
  },
];

interface CaneAnatomyExplorerProps {
  onSpeak: (text: string) => void;
  reducedMotion: boolean;
}

export function CaneAnatomyExplorer({ onSpeak, reducedMotion }: CaneAnatomyExplorerProps) {
  const [activeId, setActiveId] = React.useState<string>("beacon");
  const activePart = CANE_PARTS.find((p) => p.id === activeId) ?? CANE_PARTS[0];

  const handleSelect = (part: CanePart) => {
    setActiveId(part.id);
    playTactileCue("select");
  };

  return (
    <section
      id="interactive-cane"
      aria-labelledby="cane-anatomy-heading"
      className="py-16 md:py-24 px-4 sm:px-8 border-t"
      style={{ borderColor: "var(--cs-border)" }}
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-semibold mb-2" style={{ color: "var(--cs-accent)" }}>
            01. Anatomy of Canestep
          </p>
          <h2
            id="cane-anatomy-heading"
            className="font-display italic font-normal leading-tight text-balance"
            style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)", color: "var(--cs-ink)" }}
          >
            Built to bear steady weight and read the ground ahead.
          </h2>
          <p className="mt-4 text-base sm:text-lg leading-relaxed" style={{ color: "var(--cs-soft)" }}>
            Select any numbered point on the product photo or feature list to inspect each component.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Studio Product Photograph with Crisp Square Callout Pins */}
          <div
            className="lg:col-span-5 rounded-2xl border overflow-hidden relative flex flex-col justify-between"
            style={{
              backgroundColor: "var(--cs-surface)",
              borderColor: "var(--cs-border)",
            }}
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#12161c]">
              <img
                src="/src/assets/images/canestep_cane_studio_1797403047452.jpg"
                alt="Canestep carbon-fiber walking cane with sculpted cork handle, warm amber path light strip, and wide pivoting base"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20 pointer-events-none"
              />

              {CANE_PARTS.map((part) => {
                const selected = part.id === activeId;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => handleSelect(part)}
                    aria-label={`${part.number}. ${part.title}`}
                    aria-pressed={selected}
                    style={{
                      top: part.pinTop,
                      left: part.pinLeft,
                      transform: "translate(-50%, -50%)",
                      backgroundColor: selected ? "var(--cs-accent)" : "rgba(14, 21, 38, 0.9)",
                      color: selected ? "var(--cs-accent-ink)" : "#efe7d8",
                      borderColor: selected ? "#ffffff" : "rgba(255, 217, 166, 0.65)",
                    }}
                    className="absolute z-10 min-w-[44px] min-h-[44px] px-2 rounded-lg border-2 font-mono-tabular text-xs font-bold shadow-lg transition-transform duration-150 active:scale-95 cursor-pointer"
                  >
                    {part.number}
                  </button>
                );
              })}

              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs font-medium text-[#efe7d8]">
                <span>Canestep Model CS-1</span>
                <span className="font-mono-tabular">385 g · Carbon</span>
              </div>
            </div>
          </div>

          {/* Right: Selector Tabs + Detail Panel */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" role="tablist" aria-label="Cane components">
              {CANE_PARTS.map((part) => {
                const selected = part.id === activeId;
                return (
                  <button
                    key={part.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleSelect(part)}
                    className="text-left rounded-xl p-4 min-h-[64px] border transition-colors duration-150 flex items-start gap-4 cursor-pointer active:scale-[0.99]"
                    style={{
                      backgroundColor: selected ? "var(--cs-surface-alt)" : "var(--cs-surface)",
                      borderColor: selected ? "var(--cs-accent)" : "var(--cs-border)",
                      color: "var(--cs-ink)",
                    }}
                  >
                    <span
                      className="font-mono-tabular text-sm font-bold pt-0.5 shrink-0"
                      style={{ color: selected ? "var(--cs-accent)" : "var(--cs-muted)" }}
                    >
                      {part.number}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-base leading-snug">{part.title}</span>
                      <span className="block text-sm mt-1 truncate" style={{ color: "var(--cs-muted)" }}>
                        {part.subtitle}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activePart.id}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-2xl border p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6"
                style={{
                  backgroundColor: "var(--cs-surface)",
                  borderColor: "var(--cs-border)",
                }}
              >
                <div>
                  <div className="text-sm font-semibold font-mono-tabular mb-2" style={{ color: "var(--cs-accent)" }}>
                    Part {activePart.number} · {activePart.specValue}
                  </div>
                  <h3 className="font-display italic text-2xl sm:text-3xl mb-3" style={{ color: "var(--cs-ink)" }}>
                    {activePart.title}
                  </h3>
                  <p className="text-base leading-relaxed" style={{ color: "var(--cs-soft)" }}>
                    {activePart.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => playTactileCue(activePart.cueType)}
                    className="cs-btn-secondary"
                  >
                    <Radio className="w-4 h-4" aria-hidden="true" />
                    {activePart.cueLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSpeak(`${activePart.number}. ${activePart.title}. ${activePart.description}`)}
                    className="cs-btn-primary"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    Read aloud
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
