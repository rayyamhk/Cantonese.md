// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  type AssistChoice,
  getAssistState,
  KEY_COLUMNS,
  MOST_KEY_ROWS,
} from './assistKeyboard';
import { splitSyllable } from './syllableParts';
import type { SyllableDictionary } from './syllables';

const syllables = Object.keys(
  JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), 'public/api/syllables.json'),
      'utf8',
    ),
  ) as SyllableDictionary,
);

// Finals omitted from 粵拼對照表 (see spec Known issues)
const OMITTED_FINALS = new Set(['a', 'et', 'eu', 'em', 'ep', 'oet']);

// Checks whether a syllable can be typed from '' using only keys offered by getAssistState
const canTypeSyllable = (target: string): boolean => {
  type Node = { text: string; choice?: AssistChoice };
  const visited = new Set<string>();
  const queue: Node[] = [{ text: '' }];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const visitKey = `${current.text}|${current.choice?.kind ?? ''}`;
    if (visited.has(visitKey)) continue;
    visited.add(visitKey);

    const { step } = getAssistState(current.text, current.choice);

    if (step.kind === 'initial') {
      for (const key of step.keys) {
        if (key.piece === '') {
          queue.push({
            text: current.text,
            choice: { kind: 'noInitial', atText: current.text },
          });
        } else {
          const next = current.text + key.piece;
          if (target.startsWith(next)) queue.push({ text: next });
        }
      }
    } else if (step.kind === 'nucleus') {
      for (const key of step.keys) {
        const next = current.text + key.piece;
        if (!target.startsWith(next)) continue;
        const choice: AssistChoice | undefined =
          key.kind === 'nasal' && current.choice?.kind === 'noInitial'
            ? { kind: 'nasalFinal', atText: next }
            : undefined;
        queue.push({ text: next, choice });
      }
    } else if (step.kind === 'coda') {
      for (const key of step.keys) {
        if (key.piece === '') {
          queue.push({
            text: current.text,
            choice: { kind: 'noCoda', atText: current.text },
          });
        } else {
          const next = current.text + key.piece;
          if (target.startsWith(next)) queue.push({ text: next });
        }
      }
    } else {
      for (const key of step.keys) {
        if (current.text + key.piece === target) return true;
      }
    }
  }

  return false;
};

describe('getAssistState', () => {
  describe('step transitions and keys', () => {
    it('should start on initial with all 19 initials in table order and 無聲母 last', () => {
      const state = getAssistState('');

      expect(state.step.kind).toBe('initial');
      expect(state.step.phase).toBe('initial');
      if (state.step.kind !== 'initial') throw new Error('expected initial');
      expect(state.step.keys.map((key) => key.label)).toEqual([
        ...['b', 'p', 'm', 'f'],
        ...['d', 't', 'n', 'l'],
        ...['g', 'k', 'ng', 'h'],
        ...['gw', 'kw', 'w', 'z'],
        ...['c', 's', 'j', '無聲母'],
      ]);
      expect(state.step.keys.at(-1)).toMatchObject({
        piece: '',
        label: '無聲母',
      });
    });

    it('should move from 無聲母 to 韻母 with the 9 nuclei and 2 nasals', () => {
      const state = getAssistState('', { kind: 'noInitial', atText: '' });

      expect(state.step.kind).toBe('nucleus');
      expect(state.step.phase).toBe('final');
      if (state.step.kind !== 'nucleus') throw new Error('expected nucleus');
      expect(state.step.keys.map((key) => key.piece)).toEqual([
        ...['aa', 'a', 'e'],
        ...['i', 'o', 'u'],
        ...['oe', 'eo', 'yu'],
        ...['m', 'ng'],
      ]);
      expect(
        state.step.keys
          .filter((key) => key.kind === 'nasal')
          .map((k) => k.piece),
      ).toEqual(['m', 'ng']);
    });

    it('should move from a nucleus to its codas in table order, with 無韻尾 only when standalone', () => {
      const aaState = getAssistState('saa');
      expect(aaState.step.kind).toBe('coda');
      expect(aaState.step.phase).toBe('final');
      if (aaState.step.kind === 'coda') {
        expect(aaState.step.nucleus).toBe('aa');
        expect(aaState.step.keys.map((k) => [k.label, k.piece])).toEqual([
          ['aai', 'i'],
          ['aau', 'u'],
          ['aam', 'm'],
          ['aan', 'n'],
          ['aang', 'ng'],
          ['aap', 'p'],
          ['aat', 't'],
          ['aak', 'k'],
          ['無韻尾', ''],
        ]);
      }

      // Nuclei that cannot stand alone omit 無韻尾
      for (const [text, nucleus, expectedLabels] of [
        ['sa', 'a', ['ai', 'au', 'am', 'an', 'ang', 'ap', 'at', 'ak']],
        ['seo', 'eo', ['eoi', 'eon', 'eot']],
      ] as const) {
        const state = getAssistState(text);
        expect(state.step.kind).toBe('coda');
        if (state.step.kind === 'coda') {
          expect(state.step.nucleus).toBe(nucleus);
          expect(state.step.keys.map((k) => k.label)).toEqual(expectedLabels);
        }
      }

      // Every other nucleus includes 無韻尾
      for (const nucleus of ['aa', 'e', 'i', 'o', 'u', 'oe', 'yu']) {
        const state = getAssistState(nucleus);
        expect(state.step.kind).toBe('coda');
        if (state.step.kind === 'coda') {
          expect(state.step.keys.at(-1)).toMatchObject({
            label: '無韻尾',
            piece: '',
          });
        }
      }
    });

    it('should leave out colloquial finals eu, em, ep, oet, and et', () => {
      const eState = getAssistState('ge');
      if (eState.step.kind !== 'coda') throw new Error('expected coda step');
      expect(eState.step.keys.map((k) => k.label)).toEqual([
        'ei',
        'eng',
        'ek',
        '無韻尾',
      ]);

      const oeState = getAssistState('zoe');
      if (oeState.step.kind !== 'coda') throw new Error('expected coda step');
      expect(oeState.step.keys.map((k) => k.label)).toEqual([
        'oeng',
        'oek',
        '無韻尾',
      ]);
    });

    it('should move from a coda or 無韻尾 to 聲調 with tones 1–6', () => {
      const codaState = getAssistState('gwaang');
      expect(codaState.step.kind).toBe('tone');
      expect(codaState.step.phase).toBe('tone');
      if (codaState.step.kind === 'tone') {
        expect(
          codaState.step.keys.map((k) => `${k.piece}${k.character}`),
        ).toEqual(['1詩', '2史', '3試', '4時', '5市', '6事']);
      }

      const noCodaState = getAssistState('saa', {
        kind: 'noCoda',
        atText: 'saa',
      });
      expect(noCodaState.step.kind).toBe('tone');
      expect(noCodaState.step.phase).toBe('tone');
    });

    it('should ignore 無韻尾 for nuclei that cannot stand alone', () => {
      const state = getAssistState('sa', { kind: 'noCoda', atText: 'sa' });
      expect(state.step.kind).toBe('coda');
    });

    it('should move straight to 聲調 when m or ng is picked at 韻母', () => {
      expect(
        getAssistState('m', { kind: 'nasalFinal', atText: 'm' }).step.kind,
      ).toBe('tone');
      expect(
        getAssistState('ng', { kind: 'nasalFinal', atText: 'ng' }).step.kind,
      ).toBe('tone');
      expect(getAssistState('hm').step.kind).toBe('tone');
      expect(getAssistState('hng').step.kind).toBe('tone');
    });

    it('should return to 聲母 after a tone is picked', () => {
      const state = getAssistState('gwaang3');
      expect(state.step.kind).toBe('initial');
      expect(state.step.phase).toBe('initial');
    });
  });

  describe('reading text typed outside the keyboard', () => {
    it('should read gw and ng as initials and stay at 韻母', () => {
      expect(getAssistState('gw').step.kind).toBe('nucleus');
      expect(getAssistState('ng').step.kind).toBe('nucleus');
    });

    it('should keep a lone m at 韻母 with the nasals still offered', () => {
      const state = getAssistState('m');
      expect(state.step.kind).toBe('nucleus');
      if (state.step.kind === 'nucleus') {
        expect(
          state.step.keys.filter((k) => k.kind === 'nasal').map((k) => k.piece),
        ).toEqual(['m', 'ng']);
      }
    });

    it('should read hm as h plus nasal and move to 聲調', () => {
      expect(getAssistState('hm').step.kind).toBe('tone');
      expect(getAssistState('hng').step.kind).toBe('tone');
    });

    it('should read saa as the codas of aa', () => {
      const state = getAssistState('saa');
      expect(state.step.kind).toBe('coda');
      if (state.step.kind === 'coda') {
        expect(state.step.nucleus).toBe('aa');
      }
    });

    it('should read seoi as 聲調', () => {
      expect(getAssistState('seoi').step.kind).toBe('tone');
    });

    it('should read only what follows the last tone digit', () => {
      expect(getAssistState('maa1gw').step.kind).toBe('nucleus');
      expect(getAssistState('maa1 saa').step.kind).toBe('coda');
      expect(getAssistState('maa1 seoi').step.kind).toBe('tone');
      expect(getAssistState('maa1 seoi2').step.kind).toBe('initial');
    });

    it('should ignore silent choices once the text has changed', () => {
      expect(
        getAssistState('s', { kind: 'noInitial', atText: '' }).step.kind,
      ).toBe('nucleus');
      expect(
        getAssistState('sa', { kind: 'noCoda', atText: 'saa' }).step.kind,
      ).toBe('coda');
      expect(
        getAssistState('m', { kind: 'nasalFinal', atText: 'ng' }).step.kind,
      ).toBe('nucleus');
    });

    it('should fall back to 聲母 and remove one letter on unreadable text', () => {
      for (const unreadable of ['xyz', 'q', 'gwz', 'saax', 'bbaa', 'gep']) {
        const state = getAssistState(unreadable);
        expect(state.step.kind).toBe('initial');
        expect(state.backspaceCount).toBe(1);
        expect(state.backspaceClearsChoice).toBe(false);
      }
    });
  });

  describe('syllables.json coverage', () => {
    it('should be able to type every syllable in public/api/syllables.json except the omitted colloquial finals', () => {
      const untypable: string[] = [];
      const typableOmitted: string[] = [];

      for (const syllable of syllables) {
        const isOmitted = OMITTED_FINALS.has(splitSyllable(syllable).final);
        const typable = canTypeSyllable(syllable);

        if (!typable && !isOmitted) untypable.push(syllable);
        if (typable && isOmitted) typableOmitted.push(syllable);
      }

      expect(untypable).toEqual([]);
      expect(typableOmitted).toEqual([]);
    });
  });

  describe('backspace counts', () => {
    it('should return the character count of the last piece for each kind of piece', () => {
      // Empty
      expect(getAssistState('')).toMatchObject({
        backspaceCount: 0,
        backspaceClearsChoice: false,
      });
      // One-letter and two-letter initials
      expect(getAssistState('s').backspaceCount).toBe(1);
      expect(getAssistState('gw').backspaceCount).toBe(2);
      expect(getAssistState('ng').backspaceCount).toBe(2);
      // One-letter and two-letter nuclei
      expect(getAssistState('sa').backspaceCount).toBe(1);
      expect(getAssistState('saa').backspaceCount).toBe(2);
      expect(getAssistState('seo').backspaceCount).toBe(2);
      expect(getAssistState('aa').backspaceCount).toBe(2);
      // One-letter and two-letter codas
      expect(getAssistState('seoi').backspaceCount).toBe(1);
      expect(getAssistState('gwaang').backspaceCount).toBe(2);
      // Syllabic nasals
      expect(getAssistState('hm').backspaceCount).toBe(1);
      expect(getAssistState('hng').backspaceCount).toBe(2);
      expect(
        getAssistState('m', { kind: 'nasalFinal', atText: 'm' }),
      ).toMatchObject({ backspaceCount: 1, backspaceClearsChoice: true });
      expect(
        getAssistState('ng', { kind: 'nasalFinal', atText: 'ng' }),
      ).toMatchObject({ backspaceCount: 2, backspaceClearsChoice: true });
      // Tone
      expect(getAssistState('gwaang3').backspaceCount).toBe(1);
    });

    it('should remove no letters when stepping back over 無聲母 or 無韻尾', () => {
      expect(
        getAssistState('', { kind: 'noInitial', atText: '' }),
      ).toMatchObject({
        backspaceCount: 0,
        backspaceClearsChoice: true,
      });
      expect(
        getAssistState('saa1', { kind: 'noInitial', atText: 'saa1' }),
      ).toMatchObject({
        backspaceCount: 0,
        backspaceClearsChoice: true,
      });
      expect(
        getAssistState('saa', { kind: 'noCoda', atText: 'saa' }),
      ).toMatchObject({
        backspaceCount: 0,
        backspaceClearsChoice: true,
      });
    });
  });

  describe('ruled-out piece keys', () => {
    it("should mark the pieces the host's predicate rules out, and no piece that types nothing", () => {
      const ruledOutPieces = new Set(['b', 'gw', 'aa', 'ng']);
      const isRuledOut = (piece: string) => ruledOutPieces.has(piece);

      const initialState = getAssistState('', undefined, { isRuledOut });
      if (initialState.step.kind !== 'initial')
        throw new Error('expected initial');
      const ruledOutInitials = initialState.step.keys
        .filter((key) => key.ruledOut)
        .map((key) => key.piece);
      expect(ruledOutInitials).toEqual(['b', 'ng', 'gw']);

      const nucleusState = getAssistState('s', undefined, { isRuledOut });
      if (nucleusState.step.kind !== 'nucleus')
        throw new Error('expected nucleus');
      expect(
        nucleusState.step.keys.find((k) => k.piece === 'aa')?.ruledOut,
      ).toBe(true);
      expect(
        nucleusState.step.keys.find((k) => k.piece === 'a')?.ruledOut,
      ).toBe(false);

      // A coda is judged by its own letters, not by the nucleus before it
      const codaState = getAssistState('saa', undefined, { isRuledOut });
      if (codaState.step.kind !== 'coda') throw new Error('expected coda');
      expect(
        codaState.step.keys.filter((k) => k.ruledOut).map((k) => k.piece),
      ).toEqual(['ng']);
    });

    it('should never ask the predicate about a piece that types nothing', () => {
      const asked: string[] = [];
      const isRuledOut = (piece: string) => {
        asked.push(piece);
        return true;
      };

      getAssistState('', undefined, { isRuledOut });
      getAssistState('saa', undefined, { isRuledOut });
      expect(asked).not.toContain('');
      expect(
        getAssistState('saa', undefined, { isRuledOut }).step.keys.find(
          (k) => k.piece === '',
        ),
      ).toMatchObject({ ruledOut: false });
    });

    it('should never mark a piece ruled out without a predicate', () => {
      for (const text of ['', 's', 'saa']) {
        const { step } = getAssistState(text);
        if (step.kind === 'tone') throw new Error('expected a piece step');
        expect(step.keys.every((k) => !k.ruledOut)).toBe(true);
      }
    });
  });

  describe('keys that fit the maximum length of the host', () => {
    const piecesThatFit = (text: string, maxLength: number) => {
      const { step } = getAssistState(text, undefined, { maxLength });
      return step.keys.filter((key) => key.fits).map((key) => key.piece);
    };

    it('should offer no piece that takes the text past the length, leaving room for a tone', () => {
      // Two letters in, with room for one more letter and a tone
      expect(piecesThatFit('gw', 4)).toEqual(['a', 'e', 'i', 'o', 'u', 'm']);
      // Room for a tone only, so no letters, but 無韻尾 still leads to it
      expect(piecesThatFit('gwa', 4)).toEqual([]);
      expect(piecesThatFit('gwaa', 5)).toEqual(['']);
    });

    it('should fit every key when the length leaves room for the longest piece and a tone', () => {
      const { step } = getAssistState('', undefined, { maxLength: 3 });
      if (step.kind !== 'initial') throw new Error('expected initial');
      expect(step.keys.every((key) => key.fits)).toBe(true);
    });

    it('should offer a tone only while the text has room for it', () => {
      const room = getAssistState('gwaang', undefined, { maxLength: 7 });
      const full = getAssistState('gwaang', undefined, { maxLength: 6 });
      if (room.step.kind !== 'tone' || full.step.kind !== 'tone')
        throw new Error('expected tone');
      expect(room.step.keys.every((key) => key.fits)).toBe(true);
      expect(full.step.keys.every((key) => !key.fits)).toBe(true);
    });

    it('should fit every key when the host sets no length', () => {
      for (const text of ['', 'gw', 'gwaa', 'gwaang']) {
        const { step } = getAssistState(text);
        expect(step.keys.every((key) => key.fits)).toBe(true);
      }
    });

    it('should count the whole text, not only the syllable being typed', () => {
      // maa1 gw is 7 long, so aa and a tone take it to 10
      expect(piecesThatFit('maa1 gw', 10)).toContain('aa');
      expect(piecesThatFit('maa1 gw', 9)).not.toContain('aa');
    });
  });
});

describe('MOST_KEY_ROWS', () => {
  const rowsOf = (text: string, choice?: AssistChoice) => {
    const { step } = getAssistState(text, choice);
    const columns =
      step.kind === 'initial'
        ? KEY_COLUMNS.initial
        : step.kind === 'tone'
          ? step.keys.length
          : KEY_COLUMNS.final;
    return Math.ceil(step.keys.length / columns);
  };

  it('should be the rows of the initials, the step with the most', () => {
    expect(rowsOf('')).toBe(5);
    expect(MOST_KEY_ROWS).toBe(5);
  });

  it('should leave room for every step', () => {
    const steps = [
      rowsOf('g'), // 韻母
      ...['aa', 'a', 'e', 'i', 'o', 'u', 'oe', 'eo', 'yu'].map((nucleus) =>
        rowsOf(`g${nucleus}`),
      ), // 韻尾
      rowsOf('gaa', { kind: 'noCoda', atText: 'gaa' }), // 聲調
    ];

    for (const rows of steps) {
      expect(rows).toBeLessThanOrEqual(MOST_KEY_ROWS);
    }
  });
});
