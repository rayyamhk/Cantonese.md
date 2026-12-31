// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { JyutdleSchedule } from '@/features/jyutdle/lib/jyutdleSchedule';
import { ladderGame } from '@/features/jyutpingLadder/components/JyutpingLadder/ladderGame';
import { newLadder } from '@/features/jyutpingLadder/lib/jyutpingLadder';
import {
  getScheduledEnds,
  type LadderSchedule,
} from '@/features/jyutpingLadder/lib/ladderSchedule';
import { isTallyEvent } from '@/lib/tally/events';

const read = (name: string) =>
  JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'public/api', name), 'utf8'),
  ) as unknown;

// The event log refuses a question of another form, and nobody would notice
describe('the questions of the daily games', () => {
  it('should all be accepted by the event log for Jyutdle', () => {
    const schedule = read('jyutdle-schedule.json') as JyutdleSchedule;
    const refused = Object.entries(schedule).filter(
      ([day, question]) =>
        !isTallyEvent(
          { event: 'jyutdle-started', fields: { day, question } },
          day,
        ),
    );

    expect(Object.keys(schedule).length).toBeGreaterThan(0);
    expect(refused).toEqual([]);
  });

  it('should all be accepted by the event log for 粵拼Ladder', () => {
    const schedule = read('ladder-schedule.json') as LadderSchedule;
    // As the game itself writes it. Any par would do.
    const refused = Object.keys(schedule).filter((day) => {
      const ladder = newLadder(...getScheduledEnds(schedule, day)!, 3);
      return !isTallyEvent(ladderGame.tally!.started({ day, ladder }), day);
    });

    expect(Object.keys(schedule).length).toBeGreaterThan(0);
    expect(refused).toEqual([]);
  });
});
