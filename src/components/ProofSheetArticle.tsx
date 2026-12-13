import { useMemo } from 'react';
import { diffTokens } from '@/lib/proofDiff';
import type { MarkDecision, ProofRow } from '@/types/proof';

interface ProofSheetArticleProps {
  row: ProofRow | undefined;
  status: MarkDecision | undefined;
  changeIndex: number;
  totalChanges: number;
  hasOtherOpen: boolean;
  onKeepEarlier: () => void;
  onAcceptRevision: () => void;
  onReopen: () => void;
  onNextOpen: () => void;
}

export function ProofSheetArticle({
  row,
  status,
  changeIndex,
  totalChanges,
  hasOtherOpen,
  onKeepEarlier,
  onAcceptRevision,
  onReopen,
  onNextOpen,
}: ProofSheetArticleProps) {
  const diff = useMemo(
    () => (row ? diffTokens(row[1], row[2]) : null),
    [row],
  );

  const typeLabel = !row
    ? 'Compared'
    : !row[1]
      ? 'Insertion'
      : !row[2]
        ? 'Deletion'
        : 'Replacement';

  const positionLabel = row ? `Change ${changeIndex + 1} / ${totalChanges}` : '';

  const stateLabel =
    status === 'new'
      ? 'Revision accepted.'
      : status === 'old'
        ? 'Earlier wording retained.'
        : row
          ? 'Awaiting your decision.'
          : '';

  return (
    <article className="sheet">
      <div className="sheet-top">
        <span id="type">{typeLabel}</span>
        <span id="position">{positionLabel}</span>
      </div>
      <h2 id="section-title">{row ? row[0] : 'The drafts match.'}</h2>
      <div className="versions">
        <section>
          <h3>Earlier draft</h3>
          <p id="before">
            {!row
              ? 'No edits to review.'
              : diff?.before.length
                ? diff.before.map((seg, i) =>
                    seg.marked ? (
                      <del key={i}>{seg.text}</del>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    ),
                  )
                : 'No paragraph in this version.'}
          </p>
        </section>
        <section>
          <h3>Proposed draft</h3>
          <p id="after">
            {!row
              ? 'No edits to review.'
              : diff?.after.length
                ? diff.after.map((seg, i) =>
                    seg.marked ? (
                      <ins key={i}>{seg.text}</ins>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    ),
                  )
                : 'No paragraph in this version.'}
          </p>
        </section>
      </div>
      <div className="action">
        <button
          id="keep"
          type="button"
          disabled={!row}
          aria-pressed={status === 'old' ? 'true' : 'false'}
          onClick={onKeepEarlier}
        >
          Keep earlier
        </button>
        <button
          id="accept"
          type="button"
          disabled={!row}
          aria-pressed={status === 'new' ? 'true' : 'false'}
          onClick={onAcceptRevision}
        >
          Accept revision ✓
        </button>
        <button id="reopen" type="button" hidden={!status} onClick={onReopen}>
          Reopen change
        </button>
        <button
          id="next"
          type="button"
          hidden={!hasOtherOpen}
          onClick={onNextOpen}
        >
          Next open change →
        </button>
      </div>
      <p className="saved" id="state" aria-live="polite">
        {stateLabel}
      </p>
    </article>
  );
}
