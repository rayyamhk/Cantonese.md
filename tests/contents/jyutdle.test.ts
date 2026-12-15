// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findMistakenForms,
  type Mistake,
} from '@/features/jyutping/lib/commonMistakes';
import { buildJyutdleDictionary } from '@/features/jyutping/lib/jyutdle';
import { explainJyutdleSubmitRejection } from '@/features/jyutping/lib/jyutdleNudges';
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
  ])('should keep accurate existing hints for %s', (typed, expected) => {
    expect(
      explainJyutdleSubmitRejection('invalid', typed, typed.length, dict),
    ).toBe(expected);
  });

  it.each([
    ['jaan4', 'aa 長（三），a 短（心）。'],
    ['jaat1', 'aa 長（三），a 短（心）。'],
    ['ju4', 'j 同 yu 都要寫：jyu。'],
    ['sut3', 'yu 係一個音，兩個字母都要寫。'],
    ['lun4', '「春」嗰個音寫 eon，「門」寫 un。'],
  ])(
    'should choose a mistake that fits the typed tone for %s',
    (typed, expected) => {
      expect(
        explainJyutdleSubmitRejection('invalid', typed, typed.length, dict),
      ).toBe(expected);
    },
  );

  it('should give every single-mistake wrong spelling a hint that leads to a real syllable with the typed tone', () => {
    const byForm = new Map<string, Mistake[]>();
    for (const right of dict.validSyllables) {
      for (const { form, mistake } of findMistakenForms(right, [
        'nonJyutping',
        'misread',
        'hearing',
      ])) {
        const letters = form.slice(0, -1);
        if (dict.byLetters.has(letters)) {
          continue;
        }
        let list = byForm.get(form);
        if (!list) {
          list = [];
          byForm.set(form, list);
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
      const missingStop = /^收尾有個短促嘅 (.+)，要寫埋。$/.exec(hint);
      if (
        missingStop &&
        missingStop[1]!
          .split(' 或者 ')
          .map((part) => part.replace(/^-/, ''))
          .includes(mistake.from.replace(/^-/, ''))
      ) {
        return true;
      }
      return false;
    };

    const wrong: string[] = [];
    for (const [form, mistakes] of byForm) {
      const hint = explainJyutdleSubmitRejection(
        'invalid',
        form,
        form.length,
        dict,
      );
      if (!mistakes.some((mistake) => matchesMistake(hint, mistake))) {
        wrong.push(`${form}: got "${hint}"`);
      }
    }

    expect(byForm.size).toBeGreaterThan(4000);
    expect(wrong).toEqual([]);
  });

  it('should keep hints without a tone unchanged and independent of readings order', () => {
    const reversed = Object.fromEntries(Object.entries(syllables).reverse());
    const reversedDict = buildJyutdleDictionary(reversed);

    // Without a tone, jaan has no tone to disambiguate z -> j vs a -> aa
    expect(explainJyutdleSubmitRejection('missingTone', 'jaan', 5, dict)).toBe(
      '英文 j 嗰個音，粵拼寫 z。 記得最後加聲調（1–6）。',
    );

    for (const typed of ['jaan4', 'jaat1', 'ju4', 'sut3', 'lun4']) {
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

  it('should not leave a stray hyphen in missing-stop or multi-letter hints such as bu1', () => {
    expect(explainJyutdleSubmitRejection('invalid', 'bu1', 3, dict)).toBe(
      '收尾有個短促嘅 k 或者 t，要寫埋。',
    );

    const strayHyphens: string[] = [];
    for (const right of dict.validSyllables) {
      for (const { form } of findMistakenForms(right, [
        'nonJyutping',
        'misread',
        'hearing',
      ])) {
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
