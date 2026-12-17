import { highlightParts } from '@/dictionary';

import { ThemedText, type ThemedTextProps } from './themed-text';

type HighlightedTextProps = Omit<ThemedTextProps, 'children'> & { text: string; query: string };

/** Text with the words that match the query in bold. */
export function HighlightedText({ text, query, ...rest }: HighlightedTextProps) {
  const parts = highlightParts(text, query);
  return (
    <ThemedText {...rest}>
      {parts.some((part) => part.match)
        ? parts.map((part, index) =>
            part.match ? (
              <ThemedText key={index} {...rest} weight="bold">
                {part.text}
              </ThemedText>
            ) : (
              part.text
            ),
          )
        : text}
    </ThemedText>
  );
}
