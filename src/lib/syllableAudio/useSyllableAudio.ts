import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { createClipVoice } from './clipVoice';
import { createSyllablePlayer, type PlayOptions } from './syllablePlayer';

// The one player of the page, so that starting audio anywhere stops whatever
// was already playing elsewhere
const player = createSyllablePlayer(createClipVoice());

// Says what plays next with another voice, such as one in a test
export const setVoice = player.setVoice;

export type SyllableAudio = {
  // Plays syllables from the first, stopping whatever else was playing
  play: (syllables: readonly string[], options?: PlayOptions) => void;
  // Stops what this component is playing
  stop: () => void;
  // Whether what is playing is this component's, or with an id, whether it
  // is at a syllable of that id
  isPlaying: (id?: string) => boolean;
};

// Plays syllables on the page's player for a component, and stops what it
// started once it goes
export const useSyllableAudio = (): SyllableAudio => {
  const [owner] = useState(() => ({}));
  const current = useSyncExternalStore(
    player.subscribe,
    player.getCurrent,
    () => null,
  );

  const play = useCallback(
    (syllables: readonly string[], options?: PlayOptions) =>
      player.play(owner, syllables, options),
    [owner],
  );
  const stop = useCallback(() => player.stop(owner), [owner]);
  useEffect(() => stop, [stop]);

  const isPlaying = (id?: string) =>
    current?.owner === owner && (id === undefined || current.id === id);

  return { play, stop, isPlaying };
};
