import { keyOptions } from "./model";
export function KeySelect({
  label,
  value,
  onChange,
  sourceKey,
  disabled = false,
  emptyLabel = "Selecione o tom",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  sourceKey?: string;
  disabled?: boolean;
  emptyLabel?: string;
}) {
  return (
    <label className="chord-key-select">
      <span>{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      >
        <option value="">{emptyLabel}</option>
        {keyOptions(sourceKey).map((key) => (
          <option key={key} value={key}>
            {key}
          </option>
        ))}
      </select>
    </label>
  );
}
