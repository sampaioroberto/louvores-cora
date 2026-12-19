import type { EventSong, EventSongKeys } from "../events/types";
import { readChordKey, renderChordContent, validKey } from "./model";
export function sourceKey(song: EventSong): string | null {
  return song.sourceKey ?? readChordKey(song.content);
}
export function defaultKey(song: EventSong): string | null {
  return song.eventKey ?? sourceKey(song);
}
export function printableChord<T extends EventSong>(
  song: T,
  personalKey?: string,
): T {
  if (song.kind !== "chords") return song;
  return {
    ...song,
    content: renderChordContent(
      song.content,
      personalKey ?? defaultKey(song) ?? undefined,
      sourceKey(song) ?? undefined,
    ),
  };
}
export function songKeys(songs: EventSong[]): Record<string, EventSongKeys> {
  return Object.fromEntries(
    songs
      .filter((s) => s.kind === "chords")
      .map((s) => [
        s.id,
        {
          sourceKey: sourceKey(s),
          eventKey: s.eventKey ?? null,
          content: s.content,
        },
      ]),
  );
}
export function validSongKeys(keys: Record<string, EventSongKeys>): boolean {
  return Object.values(keys).every(
    (k) =>
      (k.content === undefined || typeof k.content === "string") &&
      (!k.sourceKey || validKey(k.sourceKey)) &&
      (!k.eventKey || validKey(k.eventKey)) &&
      (!k.eventKey ||
        (!!k.sourceKey &&
          k.sourceKey.endsWith("m") === k.eventKey.endsWith("m"))),
  );
}
