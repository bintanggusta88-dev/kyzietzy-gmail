import { useCallback, useMemo, useRef, useState } from 'react';
import { PROOF_FOLDER } from '@/data/proofManuscripts';
import {
  alignDrafts,
  filterStoredMarks,
  readProofShelf,
  validCustomDraft,
  writeProofShelf,
} from '@/lib/proofDiff';
import type {
  ManuscriptId,
  MarkDecision,
  ProofRow,
  ProofShelf,
} from '@/types/proof';

function isPresetId(id: string): id is 'opening' | 'dispatch' {
  return id === 'opening' || id === 'dispatch';
}

function resolveInitialId(shelf: ProofShelf): ManuscriptId {
  const candidate = shelf.last || 'opening';
  if (candidate === 'custom' && validCustomDraft(shelf.custom)) return 'custom';
  if (candidate !== 'custom' && isPresetId(candidate)) {
    return candidate;
  }
  return 'opening';
}

function getMarksKey(id: ManuscriptId) {
  if (id === 'opening') return 'openingMarks' as const;
  if (id === 'dispatch') return 'dispatchMarks' as const;
  return 'customMarks' as const;
}

function deriveRows(id: ManuscriptId, shelf: ProofShelf): ProofRow[] {
  if (id === 'custom' && validCustomDraft(shelf.custom)) {
    return alignDrafts(shelf.custom.old, shelf.custom.new);
  }
  const presetId = id === 'dispatch' ? 'dispatch' : 'opening';
  return PROOF_FOLDER[presetId].rows;
}

export function useClauseLoop() {
  const initialShelf = useMemo(() => readProofShelf(), []);
  const initialId = useMemo(
    () => resolveInitialId(initialShelf),
    [initialShelf],
  );
  const initialRows = useMemo(
    () => deriveRows(initialId, initialShelf),
    [initialId, initialShelf],
  );
  const initialChanges = useMemo(
    () => initialRows.map((r, i) => (r[1] !== r[2] ? i : -1)).filter((i) => i >= 0),
    [initialRows],
  );
  const initialMarks = useMemo(
    () =>
      filterStoredMarks(initialShelf[getMarksKey(initialId)], initialChanges),
    [initialChanges, initialId, initialShelf],
  );

  const [shelf, setShelf] = useState<ProofShelf>(initialShelf);
  const [activeId, setActiveId] = useState<ManuscriptId>(initialId);
  const [marks, setMarks] = useState<Record<number, MarkDecision>>(initialMarks);
  const [current, setCurrent] = useState<number>(
    () =>
      initialChanges.find((i) => !initialMarks[i]) ?? initialChanges[0] ?? -1,
  );
  const [customOpen, setCustomOpen] = useState(false);
  const [earlierText, setEarlierText] = useState(
    () => initialShelf.custom?.old ?? '',
  );
  const [laterText, setLaterText] = useState(
    () => initialShelf.custom?.new ?? '',
  );
  const [formNote, setFormNote] = useState('');

  const earlierRef = useRef<HTMLTextAreaElement>(null);
  const sourceRef = useRef<HTMLSelectElement>(null);

  const hasCustomOption = validCustomDraft(shelf.custom);

  const rows = useMemo(() => deriveRows(activeId, shelf), [activeId, shelf]);
  const changes = useMemo(
    () => rows.map((r, i) => (r[1] !== r[2] ? i : -1)).filter((i) => i >= 0),
    [rows],
  );

  const documentTitle =
    activeId === 'custom'
      ? 'Your draft pair'
      : PROOF_FOLDER[activeId === 'dispatch' ? 'dispatch' : 'opening'].name;

  const selectManuscript = useCallback(
    (requestedId: ManuscriptId, overrideShelf?: ProofShelf) => {
      const baseShelf = overrideShelf ?? shelf;
      let id = requestedId;
      if (id === 'custom' && !validCustomDraft(baseShelf.custom)) id = 'opening';
      if (id !== 'custom' && !isPresetId(id)) id = 'opening';

      const nextRows = deriveRows(id, baseShelf);
      const nextChanges = nextRows
        .map((r, i) => (r[1] !== r[2] ? i : -1)).filter((i) => i >= 0);
      const nextMarks = filterStoredMarks(
        baseShelf[getMarksKey(id)],
        nextChanges,
      );
      const nextCurrent =
        nextChanges.find((i) => !nextMarks[i]) ?? nextChanges[0] ?? -1;

      const updatedShelf: ProofShelf = { ...baseShelf, last: id };
      setShelf(updatedShelf);
      setActiveId(id);
      setMarks(nextMarks);
      setCurrent(nextCurrent);
      writeProofShelf(updatedShelf);
    },
    [shelf],
  );

  const decideCurrent = useCallback(
    (value: MarkDecision | null) => {
      if (current < 0) return;
      const nextMarks = { ...marks };
      if (value) {
        nextMarks[current] = value;
      } else {
        delete nextMarks[current];
      }
      const serializable: Record<string, MarkDecision> = {};
      for (const [k, v] of Object.entries(nextMarks)) {
        if (v) serializable[k] = v;
      }
      const updatedShelf: ProofShelf = {
        ...shelf,
        [getMarksKey(activeId)]: serializable,
      };
      setMarks(nextMarks);
      setShelf(updatedShelf);
      writeProofShelf(updatedShelf);
    },
    [activeId, current, marks, shelf],
  );

  const goNextOpen = useCallback(() => {
    const idx = changes.indexOf(current);
    const cycle = [...changes.slice(idx + 1), ...changes.slice(0, idx)];
    const next = cycle.find((i) => !marks[i]);
    if (next !== undefined) {
      setCurrent(next);
    }
  }, [changes, current, marks]);

  const openCustomDrawer = useCallback(() => {
    setCustomOpen(true);
    window.setTimeout(() => earlierRef.current?.focus(), 0);
  }, []);

  const submitCustomDraft = useCallback(() => {
    const candidate = { old: earlierText, new: laterText };
    if (!validCustomDraft(candidate)) {
      setFormNote(
        'Enter at least one draft. Each side supports 40 paragraphs and 8,000 characters.',
      );
      return;
    }
    const unchanged =
      shelf.custom &&
      shelf.custom.old === candidate.old &&
      shelf.custom.new === candidate.new;
    const nextShelf: ProofShelf = {
      ...shelf,
      custom: candidate,
      customMarks: unchanged ? shelf.customMarks : {},
    };
    setFormNote('');
    setCustomOpen(false);
    selectManuscript('custom', nextShelf);
    window.setTimeout(() => sourceRef.current?.focus(), 0);
  }, [earlierText, laterText, selectManuscript, shelf]);

  const assembledParagraphs = useMemo(
    () =>
      rows
        .map((r, i) => (marks[i] === 'new' ? r[2] : r[1]))
        .filter((text) => Boolean(text)),
    [marks, rows],
  );

  const exportFinalCopy = useCallback(() => {
    if (changes.some((i) => !marks[i])) return;
    const blob = new Blob([assembledParagraphs.join('\n\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeId}-reviewed.txt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [activeId, assembledParagraphs, changes, marks]);

  return {
    activeId,
    documentTitle,
    rows,
    changes,
    marks,
    current,
    setCurrent,
    hasCustomOption,
    customOpen,
    setCustomOpen,
    earlierText,
    setEarlierText,
    laterText,
    setLaterText,
    formNote,
    earlierRef,
    sourceRef,
    assembledParagraphs,
    selectManuscript,
    submitCustomDraft,
    exportFinalCopy,
  };
}
