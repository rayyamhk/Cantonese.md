import { setVoice, type Voice } from '@/lib/syllableAudio';

// A voice that says nothing aloud. It keeps what it was asked to say, and a
// test ends each syllable, or makes it fail, as clips would.
export const createMemoryVoice = () => {
  const prepared: string[][] = [];
  const said: { syllable: string; rate: number }[] = [];
  const cutShort: string[] = [];
  let saying:
    | {
        syllable: string;
        phrase: object;
        onEnd: () => void;
        onFail: () => void;
      }
    | undefined;

  const finish = () => {
    if (!saying) {
      throw new Error('No syllable is being said');
    }
    const finished = saying;
    saying = undefined;
    return finished;
  };

  const voice: Voice = {
    prepare: (syllables, rate) => {
      prepared.push([...syllables]);
      const phrase = {};
      let isStopped = false;
      return {
        say: (index, onEnd, onFail) => {
          const syllable = syllables[index]!;
          said.push({ syllable, rate });
          saying = {
            syllable,
            phrase,
            onEnd: () => !isStopped && onEnd(),
            onFail: () => !isStopped && onFail(),
          };
        },
        stop: () => {
          isStopped = true;
          if (saying?.phrase === phrase) {
            cutShort.push(finish().syllable);
          }
        },
      };
    },
  };

  return {
    voice,
    // The syllables of each phrase made ready, before any is said
    getPrepared: () => prepared,
    // Each syllable said, in turn
    getSaid: () => said.map(({ syllable }) => syllable),
    getRates: () => said.map(({ rate }) => rate),
    // Each syllable stopped before it ended
    getCutShort: () => cutShort,
    // Ends the syllable being said
    end: () => finish().onEnd(),
    // The syllable being said cannot be said
    fail: () => finish().onFail(),
  };
};

// Has the page's audio say what plays next with a voice in memory
export const mockVoice = () => {
  const memory = createMemoryVoice();
  setVoice(memory.voice);
  return memory;
};
