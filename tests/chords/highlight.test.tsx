import { it, expect } from "vitest";
import { render } from "@testing-library/react";
import { ChordView } from "../../src/chords/ChordView";
it("highlights chords while preserving text, whitespace and lyric words", () => {
  const content =
    "Tom: A\n[Intro] A2 A4 A2 A4\nA E\nA graça em paz\ne|--0--2--|";
  const { container } = render(
    <ChordView
      song={{ id: "c", title: "Paz", artist: "", kind: "chords", content }}
      tone="Bb"
      onTone={() => {}}
    />,
  );
  const pre = container.querySelector("pre")!;
  expect(pre.textContent).toBe(
    "Tom: Bb\n[Intro] Bb2 Bb4 Bb2 Bb4\nBb F\nA graça em paz\ne|--0--2--|",
  );
  expect(
    [...pre.querySelectorAll("strong.chord-symbol")].map((n) => n.textContent),
  ).toEqual(["Bb2", "Bb4", "Bb2", "Bb4", "Bb", "F"]);
  expect(pre.querySelectorAll("script")).toHaveLength(0);
});
