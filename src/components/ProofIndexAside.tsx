import { useRef } from 'react';
import type { MarkDecision, ProofRow } from '@/types/proof';

interface ProofIndexAsideProps {
  documentTitle: string;
  rows: readonly ProofRow[];
  changes: readonly number[];
  marks: Record<number, MarkDecision>;
  current: number;
  onSelectRow: (rowIdx: number) => void;
}

export function ProofIndexAside({
  documentTitle,
  rows,
  changes,
  marks,
  current,
  onSelectRow,
}: ProofIndexAsideProps) {
  const buttonRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const doneCount = Object.keys(marks).length;
  const totalCount = changes.length;

  return (
    <aside>
      <div className="folio">
        <span className="kicker">Proof index</span>
        <h2 id="document-title">{documentTitle}</h2>
        <span id="progress" role="status">
          {doneCount} / {totalCount} reviewed
        </span>
        <progress
          id="meter"
          value={totalCount ? doneCount : 1}
          max={totalCount || 1}
        />
      </div>
      <nav id="index" aria-label="Choose a changed paragraph">
        {changes.map((rowIdx) => {
          const mark = marks[rowIdx];
          const label =
            mark === 'new' ? 'Accepted' : mark === 'old' ? 'Kept' : 'Open';
          const isCurrent = rowIdx === current;
          return (
            <button
              key={rowIdx}
              ref={(node) => {
                buttonRefs.current[rowIdx] = node;
              }}
              type="button"
              data-row={rowIdx}
              aria-current={isCurrent ? 'true' : 'false'}
              onClick={() => {
                onSelectRow(rowIdx);
                window.setTimeout(() => {
                  buttonRefs.current[rowIdx]?.focus({ preventScroll: true });
                }, 0);
              }}
            >
              {rows[rowIdx]?.[0]}
              <span className="index-status">{label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
