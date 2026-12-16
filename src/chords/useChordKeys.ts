import { useState } from "react";
import type { EventSong } from "../events/types";
import { defaultKey, printableChord } from "./song";
export function useChordKeys() {
  const [choices, setChoices] = useState<
    Record<string, { source: string; key: string }>
  >({});
  const fingerprint = (song: EventSong) =>
    JSON.stringify([song.content, song.sourceKey, song.eventKey]);
  const keyFor = (song: EventSong) =>
    choices[song.id]?.source === fingerprint(song)
      ? choices[song.id].key
      : defaultKey(song);
  const change = (song: EventSong, key: string) =>
    setChoices((current) => {
      const next = { ...current };
      if (!key || key === defaultKey(song)) delete next[song.id];
      else next[song.id] = { source: fingerprint(song), key };
      return next;
    });
  return {
    keyFor,
    change,
    printable: <T extends EventSong>(song: T) =>
      printableChord(song, keyFor(song) ?? undefined),
  };
}
