import { it, expect, vi } from "vitest";
import { createEventRepository } from "../../src/backend/eventRepository";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/backend/database.types";
const input = {
  id: "event",
  title: "Cora",
  date: "2026-12-20",
  status: "published" as const,
  songIds: ["song"],
  songKeys: { song: { sourceKey: "C", eventKey: "D" } },
};
function fixture(networkError = false, keys = true) {
  const row = {
    id: "event",
    title: "Cora",
    event_date: input.date,
    status: "published",
    created_at: "",
    updated_at: "",
    songs: [
      {
        id: "song",
        title: "Paz",
        artist: "",
        kind: "chords",
        content: "Tom: C\nC G",
        ...(keys ? { sourceKey: "C", eventKey: "D" } : {}),
      },
    ],
  };
  const chain = {
    select: () => chain,
    eq: () => chain,
    maybeSingle: async () => ({ data: row, error: null }),
  };
  const client = {
    rpc: vi.fn(async () => ({
      data: networkError ? null : row,
      error: networkError ? Error("offline") : null,
    })),
    from: () => chain,
  };
  return {
    row,
    repo: createEventRepository(client as unknown as SupabaseClient<Database>),
  };
}
it("refuses a response from an old RPC that ignored the requested keys", async () => {
  await expect(fixture(false, false).repo.save(input)).rejects.toThrow(/tons/);
});
it("confirms a lost response only when stored keys also match", async () => {
  const { repo, row } = fixture(true);
  expect((await repo.save(input)).songs[0].eventKey).toBe("D");
  row.songs[0].eventKey = "E";
  await expect(repo.save(input)).rejects.toThrow(/confirmar/);
});
it.each([false, true])(
  "accepts refreshed source keys from a stale editor, including a lost response: %s",
  async (networkError) => {
    const { repo, row } = fixture(networkError);
    row.songs[0].content = "Tom: Em\nEm B7\nRevisada";
    row.songs[0].sourceKey = "Em";
    row.songs[0].eventKey = "Dm";
    const stale = {
      ...input,
      songKeys: {
        song: { sourceKey: "C", eventKey: "D", content: "Tom: C\nC G" },
      },
    };
    expect((await repo.save(stale)).songs[0]).toMatchObject({
      sourceKey: "Em",
      eventKey: "Dm",
    });
    row.songs[0].eventKey = "Am";
    await expect(repo.save(stale)).rejects.toThrow(/confirmar/);
  },
);
