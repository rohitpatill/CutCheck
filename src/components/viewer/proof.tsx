"use client";

import type { Anchor, DocumentKind } from "@/domain/claim";
import { useIsWide } from "@/components/use-is-wide";
import { toBands } from "@/domain/crop";
import { useTranslate } from "@/i18n/provider";
import { PageCrop } from "./page-crop";
import { useDocument } from "./use-document";

export type AnchorsByDocument = Record<DocumentKind, Anchor[]>;

/** The letter row, the bill lines and the policy clause, one above the other. */
export function Proof({
  sources,
  anchors,
  isChecked,
  onOpen,
}: {
  sources: Record<DocumentKind, string | File>;
  anchors: AnchorsByDocument;
  /** False while the policy is still being checked. */
  isChecked: boolean;
  onOpen: (anchor: Anchor) => void;
}) {
  const t = useTranslate();
  if (anchors.letter.length + anchors.bill.length + anchors.policy.length === 0) {
    return <p className="p-6 text-sm text-ink-soft">{t("viewer.noProof")}</p>;
  }
  return (
    <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-paper" tabIndex={0}>
      <div className="space-y-5 py-4">
        {(["letter", "policy", "bill"] as const).map((kind) =>
          anchors[kind].length > 0 ? (
            <Source
              key={kind}
              kind={kind}
              source={sources[kind]}
              anchors={anchors[kind]}
              onOpen={onOpen}
            />
          ) : (
            kind === "policy" &&
            isChecked && (
              <p key={kind} className="px-4 text-sm text-ink-soft">
                {t("viewer.noClauseFound")}
              </p>
            )
          ),
        )}
      </div>
    </div>
  );
}

function Source({
  kind,
  source,
  anchors,
  onOpen,
}: {
  kind: DocumentKind;
  source: string | File;
  anchors: Anchor[];
  onOpen: (anchor: Anchor) => void;
}) {
  const document = useDocument(source);
  const t = useTranslate();
  const isWide = useIsWide();
  const place = (page: number) => t("viewer.place", { document: t(`viewer.${kind}`), page });

  if (document.type === "failed") {
    return <p className="px-4 text-sm text-red">{t("viewer.failed")}</p>;
  }
  return toBands(anchors).map((band) => (
    <section key={`${band.page}-${band.top}`}>
      <div className="flex items-baseline gap-4 px-4 pb-1.5 text-sm">
        <h3 className="font-semibold">{place(band.page)}</h3>
        <button
          type="button"
          onClick={() => band.anchors[0] && onOpen(band.anchors[0])}
          className="-my-2 py-2 underline underline-offset-4"
        >
          {t("viewer.openPage")}
        </button>
      </div>
      {document.type === "loading" ? (
        <div className="relative h-20 bg-sheet">
          <span aria-hidden className="reading-bar absolute inset-x-0 bottom-0 h-1" />
        </div>
      ) : (
        <PageCrop document={document} band={band} alt={place(band.page)} fitMarks={!isWide} />
      )}
    </section>
  ));
}
