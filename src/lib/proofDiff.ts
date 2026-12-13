import { PROOF_STORAGE_KEY } from '@/data/proofManuscripts';
import type {
  CustomDraft,
  DiffSegment,
  MarkDecision,
  ProofRow,
  ProofShelf,
} from '@/types/proof';

export function splitParagraphs(text: string): string[] {
  return text.trim()
    ? text
        .trim()
        .split(/\r?\n\s*\r?\n/)
        .map((part) => part.trim())
    : [];
}

export function computeAnchors(
  left: readonly string[],
  right: readonly string[],
): [number, number][] {
  const n = left.length;
  const m = right.length;
  const table = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      table[i][j] =
        left[i] === right[j]
          ? 1 + table[i + 1][j + 1]
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (left[i] === right[j]) {
      pairs.push([i, j]);
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }
  return pairs;
}

export function alignDrafts(oldText: string, newText: string): ProofRow[] {
  const a = splitParagraphs(oldText);
  const b = splitParagraphs(newText);
  const result: ProofRow[] = [];
  let i = 0;
  let j = 0;
  for (const [x, y] of [...computeAnchors(a, b), [a.length, b.length]]) {
    while (i < x || j < y) {
      const old = i < x ? a[i++] : '';
      const fresh = j < y ? b[j++] : '';
      result.push([`Paragraph ${result.length + 1}`, old, fresh]);
    }
    if (x < a.length) {
      result.push([`Paragraph ${result.length + 1}`, a[x], b[y]]);
      i = x + 1;
      j = y + 1;
    }
  }
  return result;
}

function buildSegments(
  tokens: readonly string[],
  stableSet: Set<number>,
): DiffSegment[] {
  const out: DiffSegment[] = [];
  let index = 0;
  while (index < tokens.length) {
    const start = index;
    const normal = stableSet.has(index);
    index += 1;
    while (index < tokens.length && normal === stableSet.has(index)) {
      index += 1;
    }
    out.push({
      text: tokens.slice(start, index).join(''),
      marked: !normal,
    });
  }
  return out;
}

export function diffTokens(
  before: string,
  after: string,
): { before: DiffSegment[]; after: DiffSegment[] } {
  const a = before.match(/\s+|[^\s]+/g) || [];
  const b = after.match(/\s+|[^\s]+/g) || [];
  const stable = a.length * b.length <= 40000 ? computeAnchors(a, b) : [];
  return {
    before: buildSegments(a, new Set(stable.map((pair) => pair[0]))),
    after: buildSegments(b, new Set(stable.map((pair) => pair[1]))),
  };
}

export function validCustomDraft(
  candidate: unknown,
): candidate is CustomDraft {
  if (!candidate || typeof candidate !== 'object') return false;
  const c = candidate as Partial<CustomDraft>;
  if (typeof c.old !== 'string' || typeof c.new !== 'string') return false;
  if (c.old.length > 8000 || c.new.length > 8000) return false;
  if (!c.old.trim() && !c.new.trim()) return false;
  return (
    Math.max(splitParagraphs(c.old).length, splitParagraphs(c.new).length) <= 40
  );
}

export function filterStoredMarks(
  stored: Record<string, MarkDecision> | undefined,
  changes: readonly number[],
): Record<number, MarkDecision> {
  const next: Record<number, MarkDecision> = {};
  if (!stored) return next;
  for (const idx of changes) {
    const val = stored[String(idx)];
    if (val === 'old' || val === 'new') {
      next[idx] = val;
    }
  }
  return next;
}

export function readProofShelf(): ProofShelf {
  try {
    const raw = localStorage.getItem(PROOF_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as ProofShelf;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function writeProofShelf(shelf: ProofShelf): void {
  try {
    localStorage.setItem(PROOF_STORAGE_KEY, JSON.stringify(shelf));
  } catch {
    // ignore storage errors
  }
}
