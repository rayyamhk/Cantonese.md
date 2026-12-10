import { describe, expect, it } from 'vitest';
import type { JyutpingConverter } from '@/features/idioms/lib/jyutpingReadings';
import { render, screen } from '@/testing/test-utils';
import { MarkdownRenderer } from './MarkdownRenderer';

// Gives every character a reading, even those that should get none, so that
// only the renderer decides which characters show one
const converter: JyutpingConverter = {
  getJyutpingList: (text) =>
    Array.from(text, (character) => [character, `${character}1`]),
};

const content = `# 標題

## 第二

一個 A1，「好」。

- 列表

> 引用

[連結](/about-us) \`代碼\`
`;

// Each character that shows a reading, and that reading
const getAnnotated = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('ruby'), (ruby) => [
    ruby.firstChild?.textContent,
    ruby.querySelector('rt')?.textContent,
  ]);

// The text a reader sees without the readings
const getTextWithoutReadings = (container: HTMLElement) => {
  const copy = container.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('rt').forEach((reading) => reading.remove());
  return copy.textContent;
};

describe('with a converter', () => {
  it('should give a reading to each Chinese character of the article, and to nothing else', () => {
    const { container } = render(
      <MarkdownRenderer content={content} converter={converter} />,
    );

    expect(getAnnotated(container)).toEqual(
      Array.from('第二一個好列表引用連結', (character) => [
        character,
        `${character}1`,
      ]),
    );
  });

  it('should keep the readings from screen readers', () => {
    const { container } = render(
      <MarkdownRenderer content={content} converter={converter} />,
    );
    const readings = Array.from(container.querySelectorAll('rt'));

    expect(readings).not.toEqual([]);
    readings.forEach((reading) =>
      expect(reading).toHaveAttribute('aria-hidden', 'true'),
    );
  });

  // Its name is checked in a browser, since jsdom does not lay out <ruby>
  it('should keep the address of a link', () => {
    render(<MarkdownRenderer content={content} converter={converter} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/about-us');
  });

  it('should leave a character without a known reading as it is', () => {
    const withoutReadingFor = (unknown: string): JyutpingConverter => ({
      getJyutpingList: (text) =>
        converter
          .getJyutpingList(text)
          .map(([character, reading]) => [
            character,
            character === unknown ? null : reading,
          ]),
    });

    const { container } = render(
      <MarkdownRenderer content="一個好" converter={withoutReadingFor('個')} />,
    );

    expect(getAnnotated(container)).toEqual([
      ['一', '一1'],
      ['好', '好1'],
    ]);
    expect(getTextWithoutReadings(container)).toBe('一個好');
  });

  it('should keep the text of the article', () => {
    const { container } = render(
      <MarkdownRenderer content={content} converter={converter} />,
    );

    expect(getTextWithoutReadings(container)).toBe(
      render(<MarkdownRenderer content={content} />).container.textContent,
    );
  });
});

describe('without a converter', () => {
  it('should give no readings', () => {
    const { container } = render(<MarkdownRenderer content={content} />);
    expect(getAnnotated(container)).toEqual([]);
  });
});
