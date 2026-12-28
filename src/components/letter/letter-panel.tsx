"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { translateLetter } from "@/client/letter";
import type { IsoDate } from "@/domain/claim";
import type { Digest } from "@/domain/digest";
import { draftLetter, letterText, type Parties, replyDue } from "@/domain/letter";
import { LOCALES } from "@/i18n/locales";
import { useLanguage } from "@/i18n/provider";

type Copy = { state: "loading" } | { state: "done"; blocks: string[] } | { state: "failed" };

/** Marks what the person still has to fill in, such as "[Your name]". */
function WithBlanks({ text }: { text: string }) {
  return text.split(/(\[[^\]]+\])/).map((piece, index) =>
    index % 2 === 1 ? (
      <mark key={index} className="marked text-ink">
        {piece}
      </mark>
    ) : (
      piece
    ),
  );
}

/** For browsers that refuse the clipboard, as some do inside other apps. */
function copyTheOldWay(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
  }
}

/** The person's own calendar day, which is what they will write on the letter. */
const todayHere = (): IsoDate => new Date().toLocaleDateString("en-CA");

/**
 * The letter to the insurer, drafted from the findings. The English letter is
 * the one to send. People who read another language get a copy in it first,
 * so that they know what they are sending.
 */
export function LetterPanel({ digest, parties }: { digest: Digest; parties: Parties }) {
  const { locale, t } = useLanguage();
  const [today, setToday] = useState<IsoDate>();
  const [isOwn, setIsOwn] = useState(locale !== "en");
  const [copy, setCopy] = useState<Copy>({ state: "loading" });
  // A change of language keeps the letter open and shows the new copy first.
  const [shownIn, setShownIn] = useState(locale);
  if (shownIn !== locale) {
    setShownIn(locale);
    setIsOwn(locale !== "en");
    setCopy({ state: "loading" });
  }
  const [isCopied, setIsCopied] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const paper = useRef<HTMLDivElement>(null);

  const letter = useMemo(
    () => draftLetter(digest, parties, today ?? "2000-01-01"),
    [digest, parties, today],
  );

  useEffect(() => {
    if (!today || locale === "en") return;
    const controller = new AbortController();
    translateLetter(locale, today, digest, parties, controller.signal)
      .then((blocks) => setCopy({ state: "done", blocks }))
      .catch(() => {
        if (!controller.signal.aborted) setCopy({ state: "failed" });
      });
    return () => controller.abort();
  }, [today, locale, digest, parties]);

  if (!letter) return null;

  const date = (day: IsoDate) =>
    // The digits 0 to 9, as everywhere else in the app.
    new Intl.DateTimeFormat(`${locale}-IN-u-nu-latn`, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${day}T00:00:00Z`));

  /** Says "Copied" only when the letter really is on the clipboard. */
  async function copyLetter() {
    if (!letter) return;
    const text = letterText(letter);
    const isDone = await navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => copyTheOldWay(text));
    if (isDone) {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
      return;
    }
    // Nothing could be copied: show the English letter with its words selected,
    // so that the person can copy it by hand.
    setIsOwn(false);
    requestAnimationFrame(() => {
      if (paper.current) window.getSelection()?.selectAllChildren(paper.current);
    });
  }

  const showsOwn = isOwn && locale !== "en";
  const tab = (own: boolean, label: string) => (
    <button
      type="button"
      aria-pressed={showsOwn === own}
      onClick={() => setIsOwn(own)}
      className={`min-h-11 flex-1 border-b-4 px-2 pt-2 pb-1.5 text-sm font-semibold transition-colors ${
        showsOwn === own ? "border-marker" : "border-transparent text-ink-soft hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section ref={panel} className="mt-8 scroll-mt-3 border-t border-line-strong pt-5">
      <h2 className="text-xl font-bold tracking-tight">{t("letter.title")}</h2>
      <p className="mt-1 max-w-[60ch] text-sm text-ink-soft">{t("letter.intro")}</p>
      <button
        type="button"
        aria-expanded={today !== undefined}
        onClick={() => {
          setToday(today ? undefined : todayHere());
          setCopy({ state: "loading" });
        }}
        className={`mt-4 inline-flex h-12 items-center gap-2 rounded-md px-5 font-semibold transition-colors ${
          today
            ? "border border-ink bg-sheet hover:bg-marker-soft"
            : "bg-ink text-sheet hover:bg-ink/85"
        }`}
      >
        {today ? (
          <svg viewBox="0 0 20 20" className="size-4.5 stroke-current" fill="none" aria-hidden>
            <path d="m5 5 10 10M15 5 5 15" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 20 20" className="size-4.5 fill-current" aria-hidden>
            <path d="M2 4h16v12H2zm1.8 1.6v.5L10 10.4l6.2-4.3v-.5zm12.4 2.4L10 12.3 3.8 8v6.4h12.4z" />
          </svg>
        )}
        {t(today ? "viewer.close" : "letter.open")}
      </button>

      {today && (
        <div className="appear mt-5">
          {locale !== "en" && (
            <div role="group" className="flex border-b border-line-strong">
              {tab(true, t("letter.own", { language: LOCALES[locale] }))}
              {tab(false, t("letter.english"))}
            </div>
          )}
          {showsOwn && (
            <p className="mt-3 text-sm text-ink-soft" role="status">
              {t(
                copy.state === "loading"
                  ? "letter.translating"
                  : copy.state === "failed"
                    ? "letter.failed"
                    : "letter.ownNote",
              )}
            </p>
          )}
          {showsOwn && copy.state === "loading" && (
            <span
              aria-hidden
              className="reading-bar mt-2 block h-1 w-40 [--bar:var(--color-ink)]"
            />
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => void copyLetter()}
              className="inline-flex h-11 items-center gap-2 rounded-md border border-ink bg-marker px-4 text-sm font-semibold transition-colors hover:bg-marker-soft"
            >
              <svg viewBox="0 0 20 20" className="size-4.5 fill-current" aria-hidden>
                <path d="M6 2h9l3 3v11H6zm1.6 1.6v10.8h8.8V5.7l-2.1-2.1zM2 6h2.4v10.4H13V18H2z" />
              </svg>
              {t("letter.copy")}
            </button>
            <span role="status" className="text-sm text-green">
              {isCopied && t("letter.copied")}
            </span>
          </div>
          {(!showsOwn || copy.state !== "loading") && (
            // The letter is long. It scrolls inside its own sheet, so that the
            // cuts below stay within reach.
            <div
              ref={paper}
              tabIndex={0}
              aria-label={t("letter.title")}
              className="mt-3 max-h-[60svh] space-y-3 overflow-y-auto rounded-md bg-sheet p-4 font-serif text-sm leading-relaxed shadow-sheet sm:p-6"
            >
              {letter.map(({ text, asPrinted }, index) => {
                const own = showsOwn && copy.state === "done" && !asPrinted;
                return (
                  <p key={index} lang={own ? locale : "en-IN"} className="break-words">
                    <WithBlanks text={own ? (copy.blocks[index] ?? text) : text} />
                  </p>
                );
              })}
            </div>
          )}
          <h3 className="mt-6 font-semibold">{t("letter.next")}</h3>
          <ul className="mt-2 max-w-[62ch] list-disc space-y-1.5 pl-5 text-sm">
            <li>{t("letter.reply", { date: date(replyDue(today)) })}</li>
            <li>{t("letter.ombudsman")}</li>
          </ul>
        </div>
      )}
    </section>
  );
}
