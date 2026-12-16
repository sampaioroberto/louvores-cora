// @vitest-environment node
import { it, expect } from "vitest";
import {
  PDFDocument,
  PDFArray,
  PDFRawStream,
  decodePDFRawStream,
} from "pdf-lib";
import { generateChordsPdf } from "../../src/pdf/chords";
import { normalizeText } from "../../src/import/normalize";
import { fixtureFonts } from "./fontFixtures";
import { makePrintSongs } from "./fixtures";
import { textFonts } from "./textFonts";
import { pdfContents } from "./pdfContents";
import { renderChordContent } from "../../src/chords/model";
it("prints accidentals in one row with bold colored chords and regular lyrics", async () => {
  const result = await generateChordsPdf(
    makePrintSongs(
      "chords",
      renderChordContent("Tom: A\n[Intro] A2 A4 A2 A4\nA E\nVoz autoral", "Bb"),
    ).slice(0, 1),
    fixtureFonts,
  );
  expect(result.ok).toBe(true);
  if (result.ok) {
    const parts = (await pdfContents(result.bytes))[0];
    const intro = parts.find((p) => p.text.includes("[Intro]"))!;
    const chords = parts
      .filter((p) => p.y === intro.y)
      .map((p) => p.text)
      .join(" ");
    expect(chords).toBe("[Intro] Bb2 Bb4 Bb2 Bb4");
    const pdf = await PDFDocument.load(result.bytes);
    const fs = textFonts(pdf, 0);
    expect(fs.some((f) => f.includes("Bold"))).toBe(true);
    expect(fs.filter((f) => f.includes("Bold"))).toHaveLength(7);
    expect(fs.at(-1)).toContain("Regular");
    // The PDF operator stream must actually set a non-black RGB fill for chords.
    const contents = pdf.getPage(0).node.Contents();
    const streams =
      contents instanceof PDFArray ? contents.asArray() : [contents!];
    const operators = streams
      .map((ref) =>
        decodePDFRawStream(pdf.context.lookup(ref) as PDFRawStream).decode(),
      )
      .map((b) => new TextDecoder().decode(b))
      .join("\n");
    expect(operators).toMatch(/0\.70588\d* 0\.32549\d* 0\.03529\d* rg/);
  }
});
it("prints structured chords as chord lines and shows their key without source markup", async () => {
  const result = await generateChordsPdf(
    makePrintSongs("chords", "{key: D}\n[D]Voz [Bm]e paz").slice(0, 1),
    fixtureFonts,
  );
  expect(result.ok).toBe(true);
  if (result.ok) {
    const text = (await pdfContents(result.bytes))[0]
      .map((p) => p.text)
      .join(" ");
    expect(text).toContain("Tom: D");
    expect(text).toContain("Bm");
    expect(text).not.toContain("[D]");
  }
});
it.each([1, 3, 5, 9])(
  "prints %i chord songs on separate pages in the chosen order",
  async (count) => {
    const sample = makePrintSongs("chords", "C   G\nVerso")[0];
    const songs = Array.from({ length: count }, (_, i) => ({
      ...sample,
      id: String(i + 1),
      title: "Música " + (i + 1),
    })).reverse();
    const result = await generateChordsPdf(songs, fixtureFonts);
    expect(result).toMatchObject({ ok: true, pageCount: count });
    if (result.ok) {
      const pages = await pdfContents(result.bytes);
      expect(
        pages.map((p) =>
          p
            .filter((part) => Math.abs(part.y - p[0].y) < 0.5)
            .map((part) => part.text)
            .join(" "),
        ),
      ).toEqual(songs.map((s) => s.title));
    }
  },
);
it("rejects empty and duplicate chord selections", async () => {
  const sample = makePrintSongs("chords", "C\nVerso")[0];
  expect((await generateChordsPdf([], fixtureFonts)).ok).toBe(false);
  expect((await generateChordsPdf([sample, sample], fixtureFonts)).ok).toBe(
    false,
  );
});
it("starts short chord sheets on four separate pages and preserves tabs", async () => {
  const r = await generateChordsPdf(
    makePrintSongs("chords", "C   G\nVoz e coração"),
    fixtureFonts,
  );
  expect(r).toMatchObject({ ok: true, pageCount: 4, fontSize: 11 });
  if (r.ok) expect((await PDFDocument.load(r.bytes)).getPageCount()).toBe(4);
  expect(normalizeText("C\tG\r\nvoz")).toBe("C   G\nvoz");
});
it("continues a long song and starts the next song after it without blank pages", async () => {
  const songs = makePrintSongs("chords", "C    G\nVerso");
  songs[0].content = "C    G\n".repeat(80);
  const r = await generateChordsPdf(songs, fixtureFonts);
  expect(r.ok).toBe(true);
  if (r.ok) {
    expect(r.pageCount).toBe(5);
    const pdf = await PDFDocument.load(r.bytes);
    for (let i = 0; i < pdf.getPageCount(); i++) {
      const fonts = textFonts(pdf, i);
      expect(fonts[0]).toContain("Bold");
      expect(fonts[1]).toContain(i === 1 ? "Bold" : "Regular");
    }
  }
});
it("does not wrap an overwide line or omit unsupported characters", async () => {
  const r = await generateChordsPdf(
    makePrintSongs("chords", "C".repeat(200)),
    fixtureFonts,
  );
  expect(r).toMatchObject({
    ok: false,
    issues: [expect.objectContaining({ code: "overflow" })],
  });
  const glyph = await generateChordsPdf(
    makePrintSongs("chords", "🦄"),
    fixtureFonts,
  );
  expect(glyph.ok).toBe(false);
});
it("wraps long headings and handles an optional artist", async () => {
  const songs = makePrintSongs("chords", "C\nVoz");
  songs[0].title = "Um título comprido ".repeat(10);
  songs[0].artist = "";
  const r = await generateChordsPdf(songs, fixtureFonts);
  expect(r).toMatchObject({ ok: true, pageCount: 4 });
});
