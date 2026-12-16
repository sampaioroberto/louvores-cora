import { it, expect } from "vitest";
import { filterSongs } from "../../src/catalog/search";
it("finds lyric phrases across inline chord markers", () => {
  const song = {
    id: "c",
    title: "Paz",
    artist: "",
    kind: "chords" as const,
    content: "{key: C}\n[C]Voz [Am]e paz",
    status: "published" as const,
    createdAt: "",
    updatedAt: "",
  };
  expect(
    filterSongs([song], { kind: "chords", search: "voz e paz" }),
  ).toHaveLength(1);
});
