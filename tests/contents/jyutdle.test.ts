// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildJyutdleDictionary } from '@/features/jyutdle/lib/jyutdle';
import { explainJyutdleSubmitRejection } from '@/features/jyutdle/lib/jyutdleNudges';
import {
  findMistakenForms,
  type Mistake,
} from '@/features/jyutping/lib/commonMistakes';
import type { SyllableDictionary } from '@/features/jyutping/lib/syllables';

const syllables = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), 'public/api/syllables.json'),
    'utf8',
  ),
) as SyllableDictionary;

const dict = buildJyutdleDictionary(syllables);

describe('Jyutdle Hong Kong spelling hints against checked-in readings', () => {
  it('should name every possible right letter for chaan1 and give the same advice without tone', () => {
    const withTone = explainJyutdleSubmitRejection(
      'invalid',
      'chaan1',
      6,
      dict,
    );
    const withoutTone = explainJyutdleSubmitRejection(
      'missingTone',
      'chaan',
      6,
      dict,
    );

    expect(withTone).toBe('粵拼冇 ch，寫 c 或者 z。');
    expect(withoutTone).toBe(`${withTone} 記得最後加聲調（1–6）。`);
  });

  it('should not depend on the order of keys in syllables.json', () => {
    const reversed = Object.fromEntries(Object.entries(syllables).reverse());
    const reversedDict = buildJyutdleDictionary(reversed);

    for (const typed of ['chaan1', 'tsou2', 'chan1', 'cheung4', 'cha4']) {
      expect(
        explainJyutdleSubmitRejection('invalid', typed, typed.length, dict),
      ).toBe(
        explainJyutdleSubmitRejection(
          'invalid',
          typed,
          typed.length,
          reversedDict,
        ),
      );
    }
  });

  it.each([
    ['cheung4', '粵拼冇 ch，寫 c 或者 z。'],
    ['sheung5', '粵拼冇 sh，寫 s。'],
    ['shui2', '粵拼冇 sh，寫 s。'],
    ['cha4', '粵拼冇 ch，寫 c 或者 z。'],
  ])(
    'should give a targeted hint for two-mistake Hong Kong spelling %s',
    (typed, expected) => {
      expect(
        explainJyutdleSubmitRejection('invalid', typed, typed.length, dict),
      ).toBe(expected);
    },
  );

  it.each([
    ['yau2', '英文 y 嗰個音，粵拼寫 j。'],
    ['foong1', '粵拼冇 oo，寫 u。'],
    ['see1', '粵拼冇 ee，寫 ei 或者 i。'],
    ['bat4', '收 p、t、k，通常係 1、3、6 聲。'],
    ['soei2', 'i、n、t 前面寫 eo，唔寫 oe。'],
    ['sab6', '粵拼收 p、t、k，唔寫 b、d、g。'],
    ['tze4', '粵拼冇 tz，寫 z。'],
    ['ga6', '後面冇韻尾，一定寫 aa。'],
    ['na1', '後面冇韻尾，一定寫 aa。'],
    ['fa6', '後面冇韻尾，一定寫 aa。'],
    ['seo1', '後面冇韻尾，寫 oe。'],
    ['zeo1', '後面冇韻尾，寫 oe。'],
  ])('should give a non-Jyutping nudge for %s', (typed, expected) => {
    expect(
      explainJyutdleSubmitRejection('invalid', typed, typed.length, dict),
    ).toBe(expected);
  });

  it.each([
    'tyu2',
    'tui2',
    'tak1',
    'boi1',
    'dun1',
    'dun2',
    'dun3',
    'aam1',
    'len1',
    'bu1',
    'ju1',
    'ju4',
    'jaan4',
    'jaat1',
    'sut3',
    'lun4',
  ])(
    'should give an honest missing-syllable message for valid-looking gap %s',
    (typed) => {
      const letters = typed.slice(0, -1);
      expect(
        explainJyutdleSubmitRejection('invalid', typed, typed.length, dict),
      ).toBe(`粵拼冇「${letters}」呢個音。`);
    },
  );

  it('should give every single-mistake non-Jyutping spelling a matching hint independent of tone', () => {
    const byLetters = new Map<string, Mistake[]>();
    for (const right of dict.listAcceptableSyllables()) {
      for (const { form, mistake } of findMistakenForms(right, [
        'nonJyutping',
      ])) {
        const letters = form.slice(0, -1);
        if (dict.byLetters.has(letters)) {
          continue;
        }
        let list = byLetters.get(letters);
        if (!list) {
          list = [];
          byLetters.set(letters, list);
        }
        list.push(mistake);
      }
    }

    const matchesMistake = (hint: string, mistake: Mistake) => {
      if (hint === mistake.explanation) {
        return true;
      }
      const notInJyutping = /^粵拼冇 ([^，]+)，寫 (.+)。$/.exec(hint);
      if (
        notInJyutping &&
        notInJyutping[1] === mistake.to &&
        notInJyutping[2]!.split(' 或者 ').includes(mistake.from)
      ) {
        return true;
      }
      const gwKw = /^(.+) 係一個聲母，寫 w，唔寫 u。$/.exec(hint);
      if (gwKw && gwKw[1]!.split(' 或者 ').includes(mistake.from)) {
        return true;
      }
      return false;
    };

    const wrong: string[] = [];
    for (const [letters, mistakes] of byLetters) {
      const firstHint = explainJyutdleSubmitRejection(
        'invalid',
        `${letters}1`,
        letters.length + 1,
        dict,
      );
      if (!mistakes.some((mistake) => matchesMistake(firstHint, mistake))) {
        wrong.push(`${letters}1: got "${firstHint}"`);
      }
      for (const tone of ['2', '3', '4', '5', '6']) {
        const hint = explainJyutdleSubmitRejection(
          'invalid',
          `${letters}${tone}`,
          letters.length + 1,
          dict,
        );
        if (hint !== firstHint) {
          wrong.push(
            `${letters}${tone}: flipped from "${firstHint}" to "${hint}"`,
          );
        }
      }
    }

    expect(byLetters.size).toBeGreaterThan(1000);
    expect(wrong).toEqual([]);
  });

  it('should show only the tone reminder for valid-looking gaps missing a tone and stay independent of readings order', () => {
    const reversed = Object.fromEntries(Object.entries(syllables).reverse());
    const reversedDict = buildJyutdleDictionary(reversed);

    for (const letters of ['tyu', 'tui', 'jaan']) {
      expect(
        explainJyutdleSubmitRejection(
          'missingTone',
          letters,
          letters.length + 1,
          dict,
        ),
      ).toBe('記得最後加聲調（1–6）。');
    }

    for (const typed of ['soei2', 'tze4', 'ga6', 'seo1', 'guo1']) {
      expect(
        explainJyutdleSubmitRejection('invalid', typed, typed.length, dict),
      ).toBe(
        explainJyutdleSubmitRejection(
          'invalid',
          typed,
          typed.length,
          reversedDict,
        ),
      );
    }
  });

  it('should not leave a stray hyphen in multi-letter non-Jyutping hints', () => {
    const strayHyphens: string[] = [];
    for (const right of dict.listAcceptableSyllables()) {
      for (const { form } of findMistakenForms(right, ['nonJyutping'])) {
        const letters = form.slice(0, -1);
        if (dict.byLetters.has(letters)) {
          continue;
        }
        const hint = explainJyutdleSubmitRejection(
          'invalid',
          form,
          form.length,
          dict,
        );
        if (hint.includes('或者') && hint.includes('-')) {
          strayHyphens.push(`${form}: ${hint}`);
        }
      }
    }

    expect(strayHyphens).toEqual([]);
  });
});
