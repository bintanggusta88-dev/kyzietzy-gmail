import type { PresetManuscriptId, ProofManuscript } from '@/types/proof';

export const PROOF_STORAGE_KEY = 'clause-loop.desk.v1';

export const PROOF_FOLDER: Record<PresetManuscriptId, ProofManuscript> = {
  opening: {
    name: 'Open studio notice',
    rows: [
      [
        'Opening',
        'The stencil room opens at ten on Saturday.',
        'The stencil room opens at eleven on Saturday.',
      ],
      [
        'Venue',
        'Visitors enter through the yard on Linden Street.',
        'Visitors enter through the yard on Linden Street.',
      ],
      [
        'Session length',
        'Each printing session lasts thirty minutes.',
        'Each printing session lasts forty minutes, including wash-up.',
      ],
      [
        'Paper stock',
        '',
        'Bring one A4 sheet to test your own stock. We will supply the ink.',
      ],
      [
        'Registration',
        'Leave a message on the studio answering machine.',
        '',
      ],
      [
        'Contact',
        'Ask the host for a place in the next group.',
        'Ask the host for a place in the next group.',
      ],
    ],
  },
  dispatch: {
    name: 'Exhibition dispatch',
    rows: [
      [
        'Arrival',
        'The crates arrive on Tuesday morning.',
        'The crates arrive on Wednesday morning.',
      ],
      [
        'Unpacking',
        'Open the small crate first.',
        'Open the small crate first.',
      ],
      [
        'Wall labels',
        'Hang each label beside the frame.',
        'Set each label to the left of its frame.',
      ],
      [
        'Return trip',
        '',
        'Keep the blue blankets in the loading bay for the return trip.',
      ],
    ],
  },
};
