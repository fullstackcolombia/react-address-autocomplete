/** Accent and case insensitive matching of the typed words inside a suggestion (AA-07). */

export interface Segment {
  text: string;
  match: boolean;
}

const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Whether a match at `at` starts a word; scripts written without spaces match anywhere. */
const startsWord = (folded: string, at: number) =>
  at === 0 || !/[\p{Script=Latin}\p{N}]/u.test(folded.charAt(at - 1));

/** Splits `text` into matching and non matching runs, keeping the original characters. */
export function highlight(text: string, query: string): Segment[] {
  const chars = Array.from(text);
  // Position in `chars` of every character of the folded string.
  const origin: number[] = [];
  let folded = '';
  chars.forEach((char, index) => {
    const plain = fold(char);
    folded += plain;
    for (let i = 0; i < plain.length; i++) origin.push(index);
  });

  const marked = new Set<number>();
  // A single letter would light up half of the line, so only digits may be that short.
  const words = fold(query)
    .split(/[\s,#]+/)
    .filter((word) => word.length > 1 || /\d/.test(word));
  for (const word of words) {
    for (let at = folded.indexOf(word); at >= 0; at = folded.indexOf(word, at + 1)) {
      if (!startsWord(folded, at)) continue;
      for (let i = at; i < at + word.length; i++) marked.add(origin[i]!);
    }
  }

  const segments: Segment[] = [];
  chars.forEach((char, index) => {
    const last = segments[segments.length - 1];
    // Loose combining marks belong to the letter before them.
    const match = fold(char) === '' && last ? last.match : marked.has(index);
    if (last?.match === match) last.text += char;
    else segments.push({ text: char, match });
  });
  return segments;
}
