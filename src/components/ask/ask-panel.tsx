"use client";

import { type FormEvent, useRef, useState } from "react";
import type { Answer } from "@/client/ask";
import { ListenButton } from "@/components/speech/listen-button";
import type { Speech } from "@/components/speech/use-speech";
import type { Digest } from "@/domain/digest";
import { formatRupees } from "@/domain/money";
import { useTranslate } from "@/i18n/provider";
import { useAsk } from "./use-ask";

const EXAMPLES = ["ask.example.first", "ask.example.next"] as const;
const ANSWER_ID = "answer";

const spokenAnswer = ({ text, signature, locale }: Answer) => ({
  answer: { text, signature },
  locale,
});

/** One question about the claim, spoken or typed, answered from the findings. */
export function AskPanel({
  digest,
  speech,
  onProof,
}: {
  digest: Digest;
  speech: Speech;
  /** Shows where a deduction stands in the documents. */
  onProof: (deductionId: string) => void;
}) {
  const t = useTranslate();
  const [text, setText] = useState("");
  // Someone who asked by voice wants to hear the answer, not press another button.
  const { asking, ask, askAloud, reset } = useAsk(digest, (answer) =>
    speech.toggle(ANSWER_ID, spokenAnswer(answer)),
  );
  // On a phone the documents cover the lower half, so the answer needs the upper one.
  const panel = useRef<HTMLDivElement>(null);
  const makeRoom = () => {
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.current?.scrollIntoView({ behavior: isCalm ? "auto" : "smooth" });
  };
  const isListening = asking.state === "listening";
  const isBusy = asking.state === "hearing" || asking.state === "thinking";

  function submit(question: string) {
    speech.stop();
    setText("");
    makeRoom();
    void ask(question);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const question = text.trim();
    if (question.length >= 2) submit(question);
  }

  return (
    <div ref={panel} className="mt-3 scroll-mt-3">
      <form
        onSubmit={onSubmit}
        className="relative flex h-12 items-stretch overflow-hidden rounded-md border border-ink bg-sheet focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink"
      >
        <button
          type="button"
          disabled={isBusy}
          aria-label={t(isListening ? "ask.finish" : "ask.speak")}
          title={t(isListening ? "ask.finish" : "ask.speak")}
          onClick={() => {
            if (isListening) return asking.finish();
            speech.stop();
            makeRoom();
            void askAloud();
          }}
          className={`grid w-13 shrink-0 place-items-center transition-colors disabled:opacity-40 ${
            isListening ? "bg-red text-sheet" : "bg-marker hover:bg-marker-soft"
          }`}
        >
          <svg viewBox="0 0 20 20" className="size-5 fill-current" aria-hidden>
            {isListening ? (
              <path d="M5 5h10v10H5z" />
            ) : (
              <path d="M10 2a2.6 2.6 0 0 0-2.6 2.6v5a2.6 2.6 0 0 0 5.2 0v-5A2.6 2.6 0 0 0 10 2zM4.8 9.2v.6a5.2 5.2 0 0 0 4.4 5.1V18h1.6v-3.1a5.2 5.2 0 0 0 4.4-5.1v-.6h-1.6v.6a3.6 3.6 0 0 1-7.2 0v-.6z" />
            )}
          </svg>
        </button>
        <input
          value={isListening ? "" : text}
          onChange={(event) => setText(event.target.value)}
          disabled={isListening || isBusy}
          maxLength={300}
          enterKeyHint="send"
          aria-label={t("ask.label")}
          placeholder={t(isListening ? "ask.listening" : "ask.label")}
          className="min-w-0 flex-1 bg-transparent px-3 placeholder:text-ink-soft focus:outline-none"
        />
        <button
          type="submit"
          disabled={isListening || isBusy || text.trim().length < 2}
          className="shrink-0 px-4 text-sm font-semibold disabled:text-line-strong"
        >
          {t("ask.submit")}
        </button>
        {isListening && (
          // Moves with the voice, so the person can see they are being heard.
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-1.5 origin-left bg-red transition-transform duration-100 ease-linear"
            style={{ transform: `scaleX(${Math.max(0.04, asking.level)})` }}
          />
        )}
      </form>

      {/* The examples stay after an answer: the next question is one tap away. */}
      {!isListening && !isBusy && (
        <ul className="mt-1 flex flex-wrap gap-x-5 text-sm">
          {EXAMPLES.map((key) => (
            <li key={key}>
              <button
                type="button"
                onClick={() => submit(t(key))}
                className="py-1.5 text-left text-ink-soft underline underline-offset-4 hover:text-ink"
              >
                {t(key)}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div aria-live="polite">
        {isBusy && (
          <div className="appear mt-3">
            {asking.state === "thinking" && <p className="font-semibold">{asking.question}</p>}
            <p className="mt-1 text-sm text-ink-soft">
              {t(asking.state === "hearing" ? "ask.hearing" : "ask.thinking")}
            </p>
            <span
              aria-hidden
              className="reading-bar mt-2 block h-1 w-40 [--bar:var(--color-ink)]"
            />
          </div>
        )}
        {asking.state === "failed" && (
          <p role="alert" className="mt-3 text-sm text-red">
            {t(asking.error)}
          </p>
        )}
        {asking.state === "answered" && (
          <section className="appear relative mt-3 rounded-md bg-sheet p-4">
            <button
              type="button"
              onClick={() => {
                if (speech.playback?.id === ANSWER_ID) speech.stop();
                reset();
              }}
              aria-label={t("viewer.close")}
              title={t("viewer.close")}
              className="absolute top-0 right-0 grid size-11 place-items-center text-ink-soft hover:text-ink"
            >
              <svg viewBox="0 0 20 20" className="size-4.5 stroke-current" fill="none" aria-hidden>
                <path d="m5 5 10 10M15 5 5 15" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <h2 className="pr-8 font-semibold">{asking.question}</h2>
            <p lang={asking.answer.locale} className="mt-2 max-w-[60ch]">
              {asking.answer.text}
            </p>
            {asking.answer.cutIds.length > 0 && (
              <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
                <span className="text-ink-soft">{t("ask.proof")}:</span>
                {digest.cuts
                  .filter(({ id }) => asking.answer.cutIds.includes(id))
                  .map((cut) => (
                    <button
                      key={cut.id}
                      type="button"
                      onClick={() => onProof(cut.id)}
                      className="text-left font-semibold underline decoration-marker decoration-4 underline-offset-4"
                    >
                      {cut.description}, {formatRupees(cut.amount)}
                    </button>
                  ))}
              </div>
            )}
            <div className="mt-4">
              <ListenButton id={ANSWER_ID} spoken={spokenAnswer(asking.answer)} speech={speech} />
            </div>
            {asking.answer.isAnswered && (
              <p className="mt-3 text-sm text-ink-soft">{t("ask.note")}</p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
