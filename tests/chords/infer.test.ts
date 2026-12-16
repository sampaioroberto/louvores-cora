import { it, expect } from "vitest";
import { suggestChordKey } from "../../src/chords/infer";
it.each([
  ["[Intro] C F C G\nC Am F G C", "C"],
  ["G D/F# Em C\nAm D G", "G"],
  ["A9 D9 E/G# F#m\nBm7 E A", "A"],
  ["Am Dm E7 Am\nF Dm E7 Am", "Am"],
  ["A- D- E7 A-", "Am"],
  ["G C/G G C/G\nD Em C D G C/G", "G"],
  ["G C/G G C/G\nG C/G G C/G\nD Em D/F# Em C D G C/G\nG C/G G C/G\nD Em D/F# Em C D G C/G\nG G/F C/E D# G C/G G C/G\nG Dm C F G C/G", "G"],
  ["Bb Eb F Bb\nGm Cm F Bb", "Bb"],
  ["{key: F#}\nF# B C# F#", "F#"],
  ["[D]Voz [Bm]autoral\n[G]Paz [A]no [D]lar", "D"],
])("suggests a key from chord functions: %s", (content, key) => {
  expect(suggestChordKey(content)?.key).toBe(key);
});
it("does not invent keys for lyrics, tablature or insufficient chords", () => {
  expect(suggestChordKey("A graça de Deus\nEm todo lugar")).toBeNull();
  expect(suggestChordKey("e|--0--2--3--|\nC")).toBeNull();
});
it("marks ambiguous harmony as uncertain", () => {
  expect(suggestChordKey("C Am F G\nAm C F G")).toMatchObject({
    confidence: "low",
  });
});
