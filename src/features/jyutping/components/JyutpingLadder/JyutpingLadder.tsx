import { DailyGame } from '../DailyGame';
import { ladderGame } from './ladderGame';

// 粵拼Ladder, the day's ladder, the same for everyone
export const JyutpingLadder = () => <DailyGame game={ladderGame} />;
