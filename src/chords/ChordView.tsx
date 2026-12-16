import type { EventSong } from "../events/types";
import { KeySelect } from "./KeySelect";
import { sourceKey, defaultKey, printableChord } from "./song";
export function ChordView({
  song,
  tone,
  onTone,
  event = false,
}: {
  song: EventSong;
  tone: string | null;
  onTone: (key: string) => void;
  event?: boolean;
}) {
  const source = sourceKey(song),
    baseline = defaultKey(song);
  return (
    <div className="chord-view">
      {source ? (
        <div className="chord-controls">
          <KeySelect
            label={`Tom de ${song.title}`}
            value={tone ?? baseline ?? ""}
            sourceKey={source}
            onChange={onTone}
          />
          <span>
            {event ? "Tom do evento" : "Tom original"}: {baseline}
          </span>
          <button
            className="text-button"
            disabled={tone === baseline}
            onClick={() => onTone("")}
          >
            {event ? "Restaurar tom do evento" : "Restaurar tom original"}
          </button>
        </div>
      ) : (
        <p className="catalog-hint">Tom original não informado.</p>
      )}
      <pre className="song-content mono">
        {printableChord(song, tone ?? undefined).content}
      </pre>
    </div>
  );
}
