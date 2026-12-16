import { chordSpans, parsedChord, readChordKey } from "./model";
type Suggestion = { key: string; confidence: "high" | "low" };
const roots = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const pitches: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};
const pitch = (root: string) =>
  (pitches[root[0]] + (root[1] === "#" ? 1 : root[1] === "b" ? -1 : 0) + 12) %
  12;
export function suggestChordKey(content: string): Suggestion | null {
  const declared = readChordKey(content);
  if (declared) return { key: declared, confidence: "high" };
  const chords = content
    .split("\n")
    .flatMap((line) => {
      const inline = [...line.matchAll(/\[([^\]]+)\]/g)]
        .map((m) => parsedChord(m[1]))
        .filter((c) => c !== null);
      return inline.length
        ? inline
        : chordSpans(line).map((s) => parsedChord(s.text)!);
    })
    .map((c) => ({
      root: pitch(c.root),
      bass: pitch(c.bass ?? c.root),
      quality: /^(?:dim|[º°ø])/.test(c.suffix)
        ? 2
        : /^(?:min|m(?!aj)|-)/.test(c.suffix)
          ? 1
          : /sus|^5$/.test(c.suffix)
            ? -1
            : 0,
    }));
  if (chords.length < 3 || new Set(chords.map((c) => c.root)).size < 2)
    return null;
  const candidates = roots
    .flatMap((root, tonic) =>
      [false, true].map((minor) => {
        const degrees = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
        const qualities = minor ? [1, 2, 0, 1, 1, 0, 0] : [0, 1, 1, 0, 0, 1, 2];
        let score = 0,
          matched = 0;
        for (const [i, c] of chords.entries()) {
          const degree = (c.root - tonic + 12) % 12,
            index = degrees.indexOf(degree);
          const match =
            (index >= 0 &&
              (c.quality === -1 || qualities[index] === c.quality)) ||
            (minor && degree === 7 && c.quality === 0);
          score += match ? 3 : -2;
          if (match) matched++;
          if (degree === 0 && c.quality === (minor ? 1 : 0))
            score +=
              0.5 +
              (i === 0 && c.bass === tonic ? 3 : 0) +
              (i === chords.length - 1 && c.bass === tonic ? 4 : 0);
          // A repeated slash bass can sustain the tonic under a different chord.
          if (c.bass === tonic && c.root !== tonic)
            score += 1 + (i === chords.length - 1 ? 3 : 0);
          const previous = chords[i - 1];
          if (
            previous &&
            degree === 0 &&
            c.quality === (minor ? 1 : 0) &&
            (previous.root - tonic + 12) % 12 === 7 &&
            previous.quality === 0
          )
            score += 2;
        }
        return {
          key: root + (minor ? "m" : ""),
          score,
          coverage: matched / chords.length,
        };
      }),
    )
    .sort((a, b) => b.score - a.score);
  const [best, next] = candidates;
  return {
    key: best.key,
    confidence:
      best.coverage >= 0.85 && best.score - next.score >= 6 ? "high" : "low",
  };
}
