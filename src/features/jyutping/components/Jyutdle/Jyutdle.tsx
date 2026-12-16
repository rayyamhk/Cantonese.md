import { DailyGame } from '../DailyGame';
import { jyutdleGame } from './jyutdleGame';

// Jyutdle, the day's character to spell, the same for everyone
export const Jyutdle = () => <DailyGame game={jyutdleGame} />;
