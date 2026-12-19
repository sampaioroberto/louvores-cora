import { it, expect } from "vitest";
import {
  snapshotSelection,
  validateEvent,
  formatEventDate,
  sortEvents,
} from "../../src/events/model";
import type { Song } from "../../src/catalog/types";
const song: Song = {
  id: "one",
  title: "Canção",
  artist: "",
  kind: "lyrics",
  content: "Versão do dia",
  status: "published",
  createdAt: "",
  updatedAt: "",
};
it("refreshes published songs and keeps the last public copy after removal", () => {
  const original = snapshotSelection(["one"], [song]);
  song.content = "Alterada";
  expect(original[0].content).toBe("Versão do dia");
  expect(snapshotSelection(["one"], [song], original)[0].content).toBe(
    "Alterada",
  );
  expect(snapshotSelection(["one"], [], original)).toEqual(original);
  expect(() => snapshotSelection(["one", "one"], [song])).toThrow(/repetida/);
  expect(() => snapshotSelection(["missing"], [song])).toThrow(/publicada/);
  expect(() =>
    snapshotSelection(["one"], [{ ...song, status: "draft" }]),
  ).toThrow(/publicada/);
});
it("refreshes source keys while preserving target pitch, order and manual corrections", () => {
  const previous = [
    {
      ...song,
      kind: "chords" as const,
      content: "Tom: C\nC G\nVerso",
      sourceKey: "C",
      eventKey: "D",
    },
  ];
  const source = {
    ...song,
    kind: "chords" as const,
    content: "Tom: E\nE B\nRevisão",
  };
  expect(snapshotSelection(["one"], [source], previous)[0]).toMatchObject({
    content: source.content,
    sourceKey: "E",
    eventKey: "D",
  });
  expect(
    snapshotSelection(
      ["one"],
      [{ ...source, content: "Tom: Em\nEm B7\nRevisão" }],
      previous,
    )[0],
  ).toMatchObject({ sourceKey: "Em", eventKey: "Dm" });
  expect(
    snapshotSelection(
      ["one"],
      [
        {
          ...song,
          title: "Novo título",
          kind: "chords",
          content: previous[0].content,
        },
      ],
      [{ ...previous[0], sourceKey: "F#" }],
    )[0],
  ).toMatchObject({ sourceKey: "F#", eventKey: "D" });
  expect(
    snapshotSelection(["one"], [{ ...source, status: "draft" }], previous),
  ).toEqual(previous);
  expect(snapshotSelection(["one"], [song], previous)[0]).not.toHaveProperty(
    "eventKey",
  );
});
it("validates civil dates and requires songs only for publication", () => {
  const input = {
    id: "id",
    title: "Cora",
    date: "2026-05-16",
    status: "published" as const,
    songIds: ["one"],
  };
  expect(validateEvent(input)).toBeNull();
  expect(validateEvent({ ...input, date: "2026-02-30" })).toMatch(/data/);
  expect(validateEvent({ ...input, title: " " })).toMatch(/nome/);
  expect(validateEvent({ ...input, songIds: [] })).toMatch(/música/);
  expect(validateEvent({ ...input, songIds: [], status: "draft" })).toBeNull();
  expect(formatEventDate(input.date)).toBe("16/05/2026");
  expect(
    sortEvents([
      { id: "a", date: "2026-05-16", createdAt: "1" },
      { id: "b", date: "2026-06-01", createdAt: "1" },
    ]).map((e) => e.id),
  ).toEqual(["b", "a"]);
});
