// Pure rules for 粵拼輔助鍵盤 (the Jyutping assist keyboard).
// Reads the current text after the last tone digit and works out which step
// (聲母, 韻母 nuclei/codas, or 聲調), which keys, and what ⌫ removes.
// Built from 粵拼對照表's data so the keyboard and table can't drift, and
// independent of any host page or game.

import { FINAL_ROWS, INITIALS } from './jyutpingChart';
import { TONES } from './syllableParts';

export type AssistKeyStatus = 'correct' | 'present' | 'absent';
export type AssistKeyStatuses = Readonly<Record<string, AssistKeyStatus>>;

// The three phases shown in the step bar above the keys
export type AssistPhase = 'initial' | 'final' | 'tone';

// A choice that typed nothing (無聲母, 無韻尾), or disambiguated a lone
// syllabic nasal (m, ng) picked at 韻母. Only applies while text === atText.
export type AssistChoice =
  | { kind: 'noInitial'; atText: string }
  | { kind: 'noCoda'; atText: string }
  | { kind: 'nasalFinal'; atText: string };

export type InitialKey = {
  kind: 'initial';
  piece: string;
  label: string;
  ruledOut: boolean;
};

export type NucleusKey = {
  kind: 'nucleus' | 'nasal';
  piece: string;
  label: string;
  ruledOut: boolean;
};

export type CodaKey = {
  kind: 'coda';
  piece: string;
  label: string;
  ruledOut: boolean;
};

export type ToneKey = {
  kind: 'tone';
  tone: number;
  piece: string;
  character: string;
  status: AssistKeyStatus | undefined;
};

export type AssistStep =
  | { kind: 'initial'; phase: 'initial'; keys: InitialKey[] }
  | { kind: 'nucleus'; phase: 'final'; keys: NucleusKey[] }
  | { kind: 'coda'; phase: 'final'; nucleus: string; keys: CodaKey[] }
  | { kind: 'tone'; phase: 'tone'; keys: ToneKey[] };

export type AssistState = {
  step: AssistStep;
  backspaceCount: number;
  backspaceClearsChoice: boolean;
};

const NASAL_ROW_VOWEL = '鼻音';

const NON_EMPTY_INITIALS_LONGEST_FIRST = INITIALS.map(({ initial }) => initial)
  .filter((initial) => initial.length > 0)
  .sort((a, b) => b.length - a.length);

const NUCLEUS_ROWS = FINAL_ROWS.filter(
  ({ vowel }) => vowel !== NASAL_ROW_VOWEL,
);

const SYLLABIC_NASALS = (
  FINAL_ROWS.find(({ vowel }) => vowel === NASAL_ROW_VOWEL)?.finals ?? []
).map(({ final }) => final);

const NUCLEI_LONGEST_FIRST = NUCLEUS_ROWS.map(({ vowel }) => vowel).sort(
  (a, b) => b.length - a.length,
);

type NucleusSpec = {
  canStandAlone: boolean;
  codas: { final: string; coda: string }[];
};

const NUCLEUS_SPECS = new Map<string, NucleusSpec>(
  NUCLEUS_ROWS.map(({ vowel, finals }) => [
    vowel,
    {
      canStandAlone: finals.some(({ final }) => final === vowel),
      codas: finals
        .filter(({ final }) => final !== vowel)
        .map(({ final }) => ({ final, coda: final.slice(vowel.length) })),
    },
  ]),
);

export const isPieceRuledOut = (
  piece: string,
  statuses?: AssistKeyStatuses,
): boolean => {
  if (!statuses || piece.length === 0) return false;
  return [...piece].some((letter) => statuses[letter] === 'absent');
};

// The table's initials in its order, but with no initial at the end, at the
// keyboard's bottom right, instead of in the table's gap
const KEYBOARD_INITIALS = [
  ...INITIALS.filter(({ initial }) => initial !== ''),
  ...INITIALS.filter(({ initial }) => initial === ''),
];

const buildInitialStep = (statuses?: AssistKeyStatuses): AssistStep => ({
  kind: 'initial',
  phase: 'initial',
  keys: KEYBOARD_INITIALS.map(({ initial }) => ({
    kind: 'initial',
    piece: initial,
    label: initial || '無聲母',
    ruledOut: isPieceRuledOut(initial, statuses),
  })),
});

const buildNucleusStep = (statuses?: AssistKeyStatuses): AssistStep => ({
  kind: 'nucleus',
  phase: 'final',
  keys: [
    ...NUCLEUS_ROWS.map(({ vowel }) => ({
      kind: 'nucleus' as const,
      piece: vowel,
      label: vowel,
      ruledOut: isPieceRuledOut(vowel, statuses),
    })),
    ...SYLLABIC_NASALS.map((nasal) => ({
      kind: 'nasal' as const,
      piece: nasal,
      label: nasal,
      ruledOut: isPieceRuledOut(nasal, statuses),
    })),
  ],
});

const buildCodaStep = (
  nucleus: string,
  spec: NucleusSpec,
  statuses?: AssistKeyStatuses,
): AssistStep => {
  const keys: CodaKey[] = spec.codas.map(({ final, coda }) => ({
    kind: 'coda',
    piece: coda,
    label: final,
    ruledOut: isPieceRuledOut(coda, statuses),
  }));
  if (spec.canStandAlone) {
    keys.push({
      kind: 'coda',
      piece: '',
      label: '無韻尾',
      ruledOut: false,
    });
  }
  return { kind: 'coda', phase: 'final', nucleus, keys };
};

const buildToneStep = (statuses?: AssistKeyStatuses): AssistStep => ({
  kind: 'tone',
  phase: 'tone',
  keys: TONES.map(({ tone, character }) => {
    const piece = String(tone);
    return {
      kind: 'tone',
      tone,
      piece,
      character,
      status: statuses?.[piece],
    };
  }),
});

// Returns what follows the last tone digit (1–6), trimming leading spaces so
// space-separated phrases (e.g. "maa1 saa") read the active syllable cleanly.
const getActiveTail = (text: string): string => {
  const lastTone = text.search(/[1-6][^1-6]*$/);
  const afterTone = lastTone === -1 ? text : text.slice(lastTone + 1);
  return afterTone.trimStart();
};

export const getAssistState = (
  text: string,
  choice?: AssistChoice,
  statuses?: AssistKeyStatuses,
): AssistState => {
  const activeChoice = choice && choice.atText === text ? choice : undefined;
  const tail = getActiveTail(text);

  if (tail === '') {
    if (activeChoice?.kind === 'noInitial') {
      return {
        step: buildNucleusStep(statuses),
        backspaceCount: 0,
        backspaceClearsChoice: true,
      };
    }
    return {
      step: buildInitialStep(statuses),
      backspaceCount: text.length > 0 ? 1 : 0,
      backspaceClearsChoice: false,
    };
  }

  // A lone m or ng picked as a syllabic nasal moves straight to 聲調; otherwise
  // it could be an initial or nasal and stays at 韻母.
  if (SYLLABIC_NASALS.includes(tail) && activeChoice?.kind === 'nasalFinal') {
    return {
      step: buildToneStep(statuses),
      backspaceCount: tail.length,
      backspaceClearsChoice: true,
    };
  }

  const initial =
    NON_EMPTY_INITIALS_LONGEST_FIRST.find((candidate) =>
      tail.startsWith(candidate),
    ) ?? '';
  const afterInitial = tail.slice(initial.length);

  if (afterInitial === '') {
    return {
      step: buildNucleusStep(statuses),
      backspaceCount: initial.length,
      backspaceClearsChoice: false,
    };
  }

  // Initial followed by a syllabic nasal (e.g. hm, hng) goes straight to 聲調
  if (initial !== '' && SYLLABIC_NASALS.includes(afterInitial)) {
    return {
      step: buildToneStep(statuses),
      backspaceCount: afterInitial.length,
      backspaceClearsChoice: false,
    };
  }

  const nucleus = NUCLEI_LONGEST_FIRST.find((candidate) =>
    afterInitial.startsWith(candidate),
  );
  const spec = nucleus ? NUCLEUS_SPECS.get(nucleus) : undefined;
  if (!nucleus || !spec) {
    return {
      step: buildInitialStep(statuses),
      backspaceCount: 1,
      backspaceClearsChoice: false,
    };
  }

  const afterNucleus = afterInitial.slice(nucleus.length);

  if (afterNucleus === '') {
    if (activeChoice?.kind === 'noCoda' && spec.canStandAlone) {
      return {
        step: buildToneStep(statuses),
        backspaceCount: 0,
        backspaceClearsChoice: true,
      };
    }
    return {
      step: buildCodaStep(nucleus, spec, statuses),
      backspaceCount: nucleus.length,
      backspaceClearsChoice: false,
    };
  }

  const matchingCoda = spec.codas.find(({ coda }) => coda === afterNucleus);
  if (matchingCoda) {
    return {
      step: buildToneStep(statuses),
      backspaceCount: matchingCoda.coda.length,
      backspaceClearsChoice: false,
    };
  }

  // Unreadable as Jyutping: reset to 聲母 and let ⌫ remove one character
  return {
    step: buildInitialStep(statuses),
    backspaceCount: 1,
    backspaceClearsChoice: false,
  };
};
