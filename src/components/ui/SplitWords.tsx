type SplitWordsProps = { text: string };

/**
 * Renders text as individually addressable words for scroll-linked reveals
 * (see `data-words` in ScrollEffects). Screen readers get the plain sentence.
 */
export function SplitWords({ text }: SplitWordsProps) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <span key={`${word}-${index}`} data-word="">
            {word}
            {index < words.length - 1 ? " " : ""}
          </span>
        ))}
      </span>
    </>
  );
}
