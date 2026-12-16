import { it, expect } from "vitest";
import {
  transposeChord,
  renderChordContent,
  readChordKey,
  setChordKey,
  keyOptions,
} from "../../src/chords/model";
it("transposes roots and slash bass while preserving qualities and choosing accidentals", () => {
  expect(transposeChord("F#m7(b5)/C#", 2, false)).toBe("G#m7(b5)/D#");
  expect(transposeChord("C7M", -2, true)).toBe("Bb7M");
  expect(transposeChord("Bº", 1, false)).toBe("Cº");
  expect(transposeChord("C6/9", 2, false)).toBe("D6/9");
  expect(transposeChord("Deus", 2, false)).toBe("Deus");
});
it("transposes chord lines without changing lyric words, tablature or unknown annotations", () => {
  const input =
    "Tom: C\nC       Am\nA graça me alcançou\nF       G/B\nCaminho de paz\ne|--0--2--3--|\n[Refrão]";
  const output = renderChordContent(input, "D");
  expect(output).toContain("Tom: D\nD       Bm");
  expect(output).toContain("G       A/C#");
  expect(output).toContain("A graça me alcançou");
  expect(output).toContain("e|--0--2--3--|");
  expect(output).toContain("[Refrão]");
  expect(renderChordContent(input)).toBe(input);
});
it("renders inline chords above lyrics and preserves anchors when chord names grow", () => {
  expect(renderChordContent("{key: C}\n[Bb]Paz")).toBe("Tom: C\nBb\nPaz");
  expect(renderChordContent("{key: C}\n[C]Voz [Am]e paz", "D")).toBe(
    "Tom: D\nD   Bm\nVoz e paz",
  );
  expect(renderChordContent("Tom: C\nC D\na b", "Db")).toBe(
    "Tom: Db\nDb Eb\na b",
  );
  expect(renderChordContent("Tom: C\nC    D\na    b", "Db")).toBe(
    "Tom: Db\nDb   Eb\na    b",
  );
});
it("keeps growing chord names in the original order on a single line", () => {
  expect(
    renderChordContent(
      "Tom: A\n[Intro] A2 A4 A2 A4\nA E F#m\nPalavras intactas",
      "Bb",
    ),
  ).toBe("Tom: Bb\n[Intro] Bb2 Bb4 Bb2 Bb4\nBb F Gm\nPalavras intactas");
});
it("never inserts spaces into lyric words when chords touch or grow", () => {
  expect(
    renderChordContent("Tom: C\nC D\nAleluia", "Db").split("\n").at(-1),
  ).toBe("Aleluia");
  expect(renderChordContent("{key: C}\n[C]A[Am]mor").split("\n").at(-1)).toBe(
    "Amor",
  );
});
it("transposes annotated repetitions without changing their annotations", () => {
  const output = renderChordContent("Tom: C\nC G (2x)\nVerso", "D");
  expect(output).toContain("D A (2x)");
  expect(output).toContain("Verso");
});
it("transposes chords after section labels while preserving the labels", () => {
  const output = renderChordContent(
    "Tom: A\n[Intro] A2 A4\n[Refrão 1] A E\nVoz autoral\n[Texto desconhecido] A E",
    "B",
  );
  expect(output).toContain("[Intro] B2 B4");
  expect(output).toContain("[Refrão 1] B F#");
  expect(output).toContain("Voz autoral");
  expect(output).toContain("[Texto desconhecido] A E");
  expect(renderChordContent("Tom: C\n[C G]\nVerso", "D")).toContain("[D A]");
});
it("keeps original content unchanged, handles minor keys and forbids missing or different mode", () => {
  const original = "Tom: Am\nAm E7\nMinha canção";
  expect(renderChordContent(original, "Bm")).toContain("Bm F#7");
  expect(renderChordContent(original, "Cm")).toContain("Cm G7");
  expect(readChordKey(original)).toBe("Am");
  expect(() => renderChordContent("C G\nVerso", "D")).toThrow(/tom original/i);
  expect(() => renderChordContent(original, "C")).toThrow(/maior|menor/i);
  expect(keyOptions("Am").every((k) => k.endsWith("m"))).toBe(true);
  expect(setChordKey(original, "Em")).toBe("Tom: Em\nAm E7\nMinha canção");
});
