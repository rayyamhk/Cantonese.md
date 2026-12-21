// Pure rules for 粵拼輔助鍵盤 (the Jyutping assist keyboard).
// Reads the current text after the last tone digit and works out which step
// (聲母, 韻母 nuclei/codas, or 聲調), which keys, and what ⌫ removes.
// Built from the parts in syllableParts, as 粵拼對照表 is, so the keyboard and
// table can't drift, and independent of any host page or game.

import {
  INITIALS,
  INITIALS_LONGEST_FIRST,
  NUCLEI,
  NUCLEI_LONGEST_FIRST,
  SYLLABIC_NASALS,
  TONES,
} from './syllableParts';

// Whether the host rules a piece out, such as gw. The keyboard still offers it.
export type IsPieceRuledOut = (piece: string) => boolean;

// What a key says of a piece that is ruled out
export const RULED_OUT_PIECE_WORDS = '唔喺入面';

// What the host asks of the keys: no piece that takes its text past maxLength
// (no limit if left out), and which pieces to mark as ruled out
type AssistRules = {
  maxLength?: number;
  isRuledOut?: IsPieceRuledOut;
};

// The three phases shown in the step bar above the keys
export type AssistPhase = 'initial' | 'final' | 'tone';

// A choice that typed nothing (冇聲母, 冇韻尾), or disambiguated a lone
// syllabic nasal (m, ng) picked at 韻母. Only applies while text === atText.
export type AssistChoice =
  | { kind: 'noInitial'; atText: string }
  | { kind: 'noCoda'; atText: string }
  | { kind: 'nasalFinal'; atText: string };

type InitialKey = {
  kind: 'initial';
  piece: string;
  label: string;
  ruledOut: boolean;
  fits: boolean; // Whether the host's text has room for the piece
};

type NucleusKey = {
  kind: 'nucleus' | 'nasal';
  piece: string;
  label: string;
  ruledOut: boolean;
  fits: boolean; // Whether the host's text has room for the piece
};

type CodaKey = {
  kind: 'coda';
  piece: string;
  label: string;
  ruledOut: boolean;
  fits: boolean; // Whether the host's text has room for the piece
};

type ToneKey = {
  kind: 'tone';
  tone: number;
  piece: string;
  character: string;
  fits: boolean;
};

// A key of 聲母 or 韻母, which types its piece, or makes a choice that types
// nothing (冇聲母, 冇韻尾) when its piece is empty
export type PieceKey = InitialKey | NucleusKey | CodaKey;

// Each step has as many keys to a row as `columns`
type AssistStep = { columns: number } & (
  | { kind: 'initial'; phase: 'initial'; keys: InitialKey[] }
  | { kind: 'nucleus'; phase: 'final'; keys: NucleusKey[] }
  | { kind: 'coda'; phase: 'final'; nucleus: string; keys: CodaKey[] }
  | { kind: 'tone'; phase: 'tone'; keys: ToneKey[] }
);

type AssistState = {
  step: AssistStep;
  backspaceCount: number;
  backspaceClearsChoice: boolean;
};

type NucleusSpec = {
  canStandAlone: boolean;
  codas: string[];
};

const NUCLEUS_SPECS = new Map<string, NucleusSpec>(
  NUCLEI.map(({ nucleus, codas }) => [
    nucleus,
    {
      canStandAlone: codas.includes(''),
      codas: codas.filter((coda) => coda !== ''),
    },
  ]),
);

// What the host's rules say of each key at the current text
type KeyRules = {
  ruledOut: (piece: string) => boolean;
  fitsPiece: (piece: string) => boolean;
  fitsTone: boolean;
};

const getKeyRules = (
  text: string,
  { maxLength = Infinity, isRuledOut }: AssistRules,
): KeyRules => {
  const room = maxLength - text.length;
  return {
    // A piece that types nothing, such as 冇聲母, is never ruled out
    ruledOut: (piece) => piece !== '' && Boolean(isRuledOut?.(piece)),
    // A syllable ends with its tone, so what comes before it leaves room for one
    fitsPiece: (piece) => piece.length < room,
    fitsTone: room >= 1,
  };
};

// The table's initials in its order, but with no initial at the end, at the
// keyboard's bottom right, instead of in the table's gap
const KEYBOARD_INITIALS = [
  ...INITIALS.filter((initial) => initial !== ''),
  ...INITIALS.filter((initial) => initial === ''),
];

// How many keys a row has: the initials, and the nuclei or the codas
const KEY_COLUMNS = { initial: 4, final: 3 } as const;

// The rows of the step with the most, the initials, so that the keyboard keeps
// one height and its 提交 and ⌫ never move under a reader's thumb. The tones
// take one row.
export const MOST_KEY_ROWS = Math.max(
  Math.ceil(KEYBOARD_INITIALS.length / KEY_COLUMNS.initial),
  Math.ceil((NUCLEI.length + SYLLABIC_NASALS.length) / KEY_COLUMNS.final),
  ...NUCLEI.map(({ codas }) => Math.ceil(codas.length / KEY_COLUMNS.final)),
  1,
);

const buildInitialStep = (rules: KeyRules): AssistStep => ({
  kind: 'initial',
  phase: 'initial',
  columns: KEY_COLUMNS.initial,
  keys: KEYBOARD_INITIALS.map((initial) => ({
    kind: 'initial',
    piece: initial,
    label: initial || '冇聲母',
    ruledOut: rules.ruledOut(initial),
    fits: rules.fitsPiece(initial),
  })),
});

const buildNucleusStep = (rules: KeyRules): AssistStep => ({
  kind: 'nucleus',
  phase: 'final',
  columns: KEY_COLUMNS.final,
  keys: [
    ...NUCLEI.map(({ nucleus }) => ({
      kind: 'nucleus' as const,
      piece: nucleus,
      label: nucleus,
      ruledOut: rules.ruledOut(nucleus),
      fits: rules.fitsPiece(nucleus),
    })),
    ...SYLLABIC_NASALS.map((nasal) => ({
      kind: 'nasal' as const,
      piece: nasal,
      label: nasal,
      ruledOut: rules.ruledOut(nasal),
      fits: rules.fitsPiece(nasal),
    })),
  ],
});

const buildCodaStep = (
  nucleus: string,
  spec: NucleusSpec,
  rules: KeyRules,
): AssistStep => {
  const keys: CodaKey[] = spec.codas.map((coda) => ({
    kind: 'coda',
    piece: coda,
    label: nucleus + coda,
    ruledOut: rules.ruledOut(coda),
    fits: rules.fitsPiece(coda),
  }));
  if (spec.canStandAlone) {
    keys.push({
      kind: 'coda',
      piece: '',
      label: '冇韻尾',
      ruledOut: false,
      fits: rules.fitsPiece(''),
    });
  }
  return {
    kind: 'coda',
    phase: 'final',
    columns: KEY_COLUMNS.final,
    nucleus,
    keys,
  };
};

const buildToneStep = (rules: KeyRules): AssistStep => ({
  kind: 'tone',
  phase: 'tone',
  columns: TONES.length, // One row
  keys: TONES.map(({ tone, character }) => ({
    kind: 'tone',
    tone,
    piece: String(tone),
    character,
    fits: rules.fitsTone,
  })),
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
  hostRules: AssistRules = {},
): AssistState => {
  const rules = getKeyRules(text, hostRules);
  const activeChoice = choice && choice.atText === text ? choice : undefined;
  const tail = getActiveTail(text);

  if (tail === '') {
    if (activeChoice?.kind === 'noInitial') {
      return {
        step: buildNucleusStep(rules),
        backspaceCount: 0,
        backspaceClearsChoice: true,
      };
    }
    return {
      step: buildInitialStep(rules),
      backspaceCount: text.length > 0 ? 1 : 0,
      backspaceClearsChoice: false,
    };
  }

  // A lone m or ng picked as a syllabic nasal moves straight to 聲調; otherwise
  // it could be an initial or nasal and stays at 韻母.
  if (SYLLABIC_NASALS.includes(tail) && activeChoice?.kind === 'nasalFinal') {
    return {
      step: buildToneStep(rules),
      backspaceCount: tail.length,
      backspaceClearsChoice: true,
    };
  }

  const initial =
    INITIALS_LONGEST_FIRST.find((candidate) => tail.startsWith(candidate)) ??
    '';
  const afterInitial = tail.slice(initial.length);

  if (afterInitial === '') {
    return {
      step: buildNucleusStep(rules),
      backspaceCount: initial.length,
      backspaceClearsChoice: false,
    };
  }

  // Initial followed by a syllabic nasal (e.g. hm, hng) goes straight to 聲調
  if (initial !== '' && SYLLABIC_NASALS.includes(afterInitial)) {
    return {
      step: buildToneStep(rules),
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
      step: buildInitialStep(rules),
      backspaceCount: 1,
      backspaceClearsChoice: false,
    };
  }

  const afterNucleus = afterInitial.slice(nucleus.length);

  if (afterNucleus === '') {
    if (activeChoice?.kind === 'noCoda' && spec.canStandAlone) {
      return {
        step: buildToneStep(rules),
        backspaceCount: 0,
        backspaceClearsChoice: true,
      };
    }
    return {
      step: buildCodaStep(nucleus, spec, rules),
      backspaceCount: nucleus.length,
      backspaceClearsChoice: false,
    };
  }

  if (spec.codas.includes(afterNucleus)) {
    return {
      step: buildToneStep(rules),
      backspaceCount: afterNucleus.length,
      backspaceClearsChoice: false,
    };
  }

  // Unreadable as Jyutping: reset to 聲母 and let ⌫ remove one character
  return {
    step: buildInitialStep(rules),
    backspaceCount: 1,
    backspaceClearsChoice: false,
  };
};
