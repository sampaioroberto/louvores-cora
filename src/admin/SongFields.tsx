import { useId } from "react";
import type { SongDraft, SongKind } from "../catalog/types";
import { KeySelect } from "../chords/KeySelect";
import { readChordKey, setChordKey } from "../chords/model";
import { suggestChordKey } from "../chords/infer";
export function SongFields({
  value,
  onChange,
  disabled = false,
  contentLabel = "Conteúdo",
  autoFocusTitle = false,
}: {
  value: SongDraft;
  onChange: (s: SongDraft) => void;
  disabled?: boolean;
  contentLabel?: string;
  autoFocusTitle?: boolean;
}) {
  const id = useId();
  const suggestion =
    value.kind === "chords" && !readChordKey(value.content)
      ? suggestChordKey(value.content)
      : null;
  return (
    <div className="song-fields">
      <label htmlFor={id + "title"}>
        Título
        <input
          id={id + "title"}
          className="song-title-input"
          autoFocus={autoFocusTitle}
          value={value.title}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
          required
          disabled={disabled}
        />
      </label>
      <label htmlFor={id + "kind"}>
        Tipo de conteúdo
        <select
          id={id + "kind"}
          value={value.kind}
          onChange={(e) =>
            onChange({ ...value, kind: e.target.value as SongKind })
          }
          disabled={disabled}
        >
          <option value="lyrics">Letra</option>
          <option value="chords">Cifra</option>
        </select>
      </label>
      {value.kind === "chords" && (
        <KeySelect
          label="Tom original"
          value={readChordKey(value.content) ?? ""}
          disabled={disabled}
          onChange={(key) => {
            if (key)
              onChange({ ...value, content: setChordKey(value.content, key) });
          }}
          emptyLabel="Não informado"
        />
      )}
      {suggestion && (
        <div className="key-suggestion">
          <p>
            Tom sugerido: {suggestion.key}
            {suggestion.confidence === "low" ? " · confira antes de usar" : ""}
          </p>
          <button
            className="text-button"
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange({
                ...value,
                content: setChordKey(value.content, suggestion.key),
              })
            }
          >
            Usar tom {suggestion.key}
          </button>
        </div>
      )}
      <label htmlFor={id + "content"}>
        {contentLabel}
        <textarea
          id={id + "content"}
          className={value.kind === "chords" ? "mono" : ""}
          value={value.content}
          onChange={(e) => onChange({ ...value, content: e.target.value })}
          rows={11}
          wrap={value.kind === "chords" ? "off" : "soft"}
          required
          disabled={disabled}
        />
      </label>
    </div>
  );
}
