export type PresetManuscriptId = 'opening' | 'dispatch';
export type ManuscriptId = PresetManuscriptId | 'custom';
export type MarkDecision = 'old' | 'new';
export type ProofRow = [label: string, before: string, after: string];

export interface ProofManuscript {
  name: string;
  rows: ProofRow[];
}

export interface CustomDraft {
  old: string;
  new: string;
}

export interface ProofShelf {
  last?: ManuscriptId;
  custom?: CustomDraft;
  openingMarks?: Record<string, MarkDecision>;
  dispatchMarks?: Record<string, MarkDecision>;
  customMarks?: Record<string, MarkDecision>;
}

export interface DiffSegment {
  text: string;
  marked: boolean;
}
