import type { ProofRow } from '@/types/proof';
import { HERO_IMAGE_URL } from "@/components/pack/shared/heroAsset";

interface ClauseHeroProps {
  documentTitle: string;
  currentRow: ProofRow | undefined;
}

export function ClauseHero({ documentTitle, currentRow }: ClauseHeroProps) {
  const visibleNotes = [
    currentRow?.[0] || 'Proof index',
    currentRow?.[1] || '',
    currentRow?.[2] || '',
  ];

  return (
    <section className="lead">
      <div>
        <p className="kicker">Version comparison</p>
        <h1>
          Read the <em>revision.</em>
        </h1>
        <p>
          Two drafts, paragraph by paragraph. Keep the edits that belong in the
          final copy.
        </p>
      </div>
      <figure>
        <div className="proof-pile" aria-hidden="true">
          {visibleNotes.map((note, idx) => (
            <span key={idx} hidden={!note}>
              {note}
            </span>
          ))}
        </div>
        <a
          className="proof-jump"
          href="#review"
          aria-label="Open the manuscript at the review desk"
        >
          {HERO_IMAGE_URL ? (
            <img
              src={HERO_IMAGE_URL}
              alt="Annotated proofs with lime highlights and red pencil corrections."
              width={1100}
              height={733}
            />
          ) : null}
          <span className="proof-caption" id="proof-caption">
            {documentTitle}
          </span>
        </a>
      </figure>
    </section>
  );
}
