// A character with its reading over it. Screen readers read the character, and
// find the reading in the plain line.
export const CharacterRuby = ({
  character,
  reading,
  characterClassName,
}: {
  character: string;
  reading: string;
  characterClassName?: string;
}) => (
  <ruby className="mx-[0.15em]">
    <span className={characterClassName}>{character}</span>
    <rt
      aria-hidden
      className="text-muted-foreground pb-[0.3em] text-[max(0.6em,11px)]"
    >
      {reading}
    </rt>
  </ruby>
);
