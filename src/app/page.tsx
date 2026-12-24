import { Intake } from "@/components/intake/intake";
import { LetterExcerpt } from "@/components/letter-excerpt";
import { sampleClaim, sampleFindings } from "@/data/sample";

const SHOWN = ["Room rent above eligibility", "Implants", "Surgeon fee"];

export default function HomePage() {
  const { letter } = sampleClaim;
  return (
    <main>
      <Intake>
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-8 pb-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-14 lg:pb-24">
          <div>
            <h1 className="text-[clamp(2.5rem,6.2vw,4.75rem)] leading-[0.98] font-bold tracking-[-0.03em]">
              Your insurer cut your claim. <span className="marked">Check every rupee.</span>
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-ink-soft">
              CutCheck compares every deduction with your own policy. It shows which cuts the
              wording backs, which it contradicts, and which your insurer never explained, with the
              proof marked on the page.
            </p>
          </div>
          <LetterExcerpt
            letter={letter}
            findings={sampleFindings}
            marked={letter.deductions.filter(({ description }) => SHOWN.includes(description))}
          />
        </section>
      </Intake>
    </main>
  );
}
