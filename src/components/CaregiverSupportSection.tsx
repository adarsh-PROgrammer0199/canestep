import { Volume2 } from "lucide-react";

interface CaregiverSupportSectionProps {
  onSpeak: (text: string) => void;
}

const STORIES = [
  {
    name: "Margaret Alvarez, 78",
    role: "Macular degeneration",
    quote:
      "Before Canestep, twilight shadows hid every curb. The warm light pool and gentle thumb pulse gave me my evening walks back.",
  },
  {
    name: "Dr. Thomas Lindqvist",
    role: "Orientation & Mobility Specialist",
    quote:
      "Pairing a contoured offset palm grip with a self-standing wide base reduces wrist fatigue for older adults in the first week.",
  },
];

export function CaregiverSupportSection({ onSpeak }: CaregiverSupportSectionProps) {
  return (
    <section
      id="support"
      aria-labelledby="support-heading"
      className="py-16 md:py-24 px-4 sm:px-8 border-t"
      style={{ borderColor: "var(--cs-border)" }}
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Real Editorial Photograph */}
        <div className="lg:col-span-6">
          <div
            className="rounded-2xl border overflow-hidden aspect-[4/3]"
            style={{ borderColor: "var(--cs-border)", backgroundColor: "var(--cs-surface)" }}
          >
            <img
              src="/src/assets/images/canestep_elder_walk_1797403048671.jpg"
              alt="Older adult walking calmly along a quiet neighborhood sidewalk at twilight with a Canestep supportive walking cane"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Right: Everyday Independence Stories */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: "var(--cs-accent)" }}>
              02. Everyday Independence
            </p>
            <h2
              id="support-heading"
              className="font-display italic font-normal leading-tight text-balance"
              style={{ fontSize: "clamp(2rem, 3.8vw, 3rem)", color: "var(--cs-ink)" }}
            >
              Calmstep confidence at any hour.
            </h2>
          </div>

          <div className="divide-y" style={{ borderColor: "var(--cs-border)" }}>
            {STORIES.map((story) => (
              <article key={story.name} className="py-6 first:pt-2" style={{ borderColor: "var(--cs-border)" }}>
                <p className="text-base sm:text-lg leading-relaxed" style={{ color: "var(--cs-ink)" }}>
                  &ldquo;{story.quote}&rdquo;
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="text-sm">
                    <span className="font-semibold" style={{ color: "var(--cs-accent)" }}>
                      {story.name}
                    </span>
                    <span className="mx-2" aria-hidden="true" style={{ color: "var(--cs-muted)" }}>
                      ·
                    </span>
                    <span style={{ color: "var(--cs-muted)" }}>{story.role}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeak(`${story.name}, ${story.role}. ${story.quote}`)}
                    aria-label={`Read quote from ${story.name} aloud`}
                    className="cs-btn-secondary !min-h-[40px] !px-4 !py-2 text-xs"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    Listen
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
