import Link from "next/link";
import { Intake } from "@/components/intake/intake";
import { LetterExcerpt } from "@/components/letter-excerpt";
import { sampleClaim, sampleFindings } from "@/data/sample";
import { getLanguage } from "@/i18n/load";

const SHOWN = ["Room rent above eligibility", "Implants", "Surgeon fee"];

export default async function HomePage() {
  const { t } = await getLanguage();
  const { letter } = sampleClaim;
  return (
    <main>
      <Intake>
        <section className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-10 px-4 pt-8 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:pt-14 lg:pb-24">
          <div>
            <h1 className="hero text-[clamp(2.5rem,6.2vw,4.75rem)] leading-[0.98] font-bold tracking-[-0.03em]">
              {t.rich("home.headline", {
                highlight: <span className="marked">{t("home.highlight")}</span>,
              })}
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-ink-soft">
              {t("home.intro")}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link
                href="/sample"
                className="inline-flex h-12 items-center rounded-md bg-ink px-6 font-semibold text-sheet transition-colors hover:bg-ink/85"
              >
                {t("intake.sample")}
              </Link>
              <a href="#add" className="-my-2 py-2 font-semibold underline underline-offset-4">
                {t("sample.own")}
              </a>
            </div>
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
