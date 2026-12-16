const sharp = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const flat = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const notes: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  "E#": 5,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
  Cb: 11,
  "B#": 0,
};
export function validKey(value: string): boolean {
  return /^[A-G](?:#|b)?m?$/.test(value);
}
export function keyOptions(sourceKey?: string): string[] {
  const roots = [
    "C",
    "C#",
    "Db",
    "D",
    "D#",
    "Eb",
    "E",
    "F",
    "F#",
    "Gb",
    "G",
    "G#",
    "Ab",
    "A",
    "A#",
    "Bb",
    "B",
  ];
  return sourceKey
    ? roots.map((root) => root + (sourceKey.endsWith("m") ? "m" : ""))
    : [...roots, ...roots.map((root) => root + "m")];
}
const keyLine =
  /^\s*(?:Tom:\s*([A-G](?:#|b|♯|♭)?m?)|\{key:\s*([A-G](?:#|b|♯|♭)?m?)\s*\})\s*$/i;
function normalizeKey(value: string) {
  return (
    value[0].toUpperCase() +
    value.slice(1).replaceAll("♯", "#").replaceAll("♭", "b").replace(/M$/, "m")
  );
}
export function readChordKey(content: string): string | null {
  for (const line of content.split("\n")) {
    const m = line.match(keyLine);
    if (m) return normalizeKey(m[1] ?? m[2]);
  }
  return null;
}
export function setChordKey(content: string, key: string): string {
  if (!validKey(key)) throw Error("Tom inválido.");
  return (
    "Tom: " +
    key +
    "\n" +
    content
      .split("\n")
      .filter((line) => !keyLine.test(line))
      .join("\n")
  );
}
export function parsedChord(
  value: string,
): { root: string; suffix: string; bass?: string } | null {
  const m = value
    .replaceAll("♯", "#")
    .replaceAll("♭", "b")
    .match(/^([A-G](?:#|b)?)(.*)$/);
  if (!m) return null;
  const bass = m[2].match(/\/([A-G](?:#|b)?)$/);
  const suffix = bass ? m[2].slice(0, -bass[0].length) : m[2];
  if (
    !/^(?:(?:maj|min|dim|aug|sus|add|m|M|Δ|º|°|ø)|[\d#b()+\-/,])*$/.test(suffix)
  )
    return null;
  let depth = 0;
  for (const char of suffix) {
    if (char === "(") depth++;
    if (char === ")" && --depth < 0) return null;
  }
  if (depth) return null;
  return { root: m[1], suffix, bass: bass?.[1] };
}
export function transposeChord(
  value: string,
  semitones: number,
  flats: boolean,
): string {
  const chord = parsedChord(value);
  if (!chord) return value;
  const pitch = (note: string) =>
    (flats ? flat : sharp)[(((notes[note] + semitones) % 12) + 12) % 12];
  return (
    pitch(chord.root) +
    chord.suffix +
    (chord.bass ? "/" + pitch(chord.bass) : "")
  );
}
type Token = {
  start: number;
  text: string;
  core: string;
  prefix: string;
  suffix: string;
};
function chordLine(line: string): Token[] | null {
  const found: Token[] = [];
  for (const match of line.matchAll(
    /\[(?:Intro|Solo|Instrumental|Final|Interlúdio|Refrão|Pré-Refrão|Verso|Estrofe|Ponte)(?:\s+\d+)?\]|\S+/gi,
  )) {
    const token = match[0];
    if (
      /^(?:[|:/()[\]\d.\-]+|N\.?C\.?|\(?\d+x\)?|\[\d+x\]|x\d+|\(bis\))$/i.test(
        token,
      ) ||
      /^\[(?:Intro|Solo|Instrumental|Final|Interlúdio|Refrão|Pré-Refrão|Verso|Estrofe|Ponte)(?:\s+\d+)?\]$/i.test(
        token,
      ) ||
      /^(?:Intro|Solo|Instrumental|Final|Interlúdio|Refrão|Pré-Refrão|Verso|Estrofe|Ponte):$/i.test(
        token,
      )
    )
      continue;
    const prefix = token.match(/^[|:(\[]*/)?.[0] ?? "";
    let core = token.slice(prefix.length),
      suffix = core.match(/[|:,\]]*$/)?.[0] ?? "";
    core = core.slice(0, core.length - suffix.length);
    const closings = prefix.split("(").length - 1;
    for (let i = 0; i < closings && core.endsWith(")"); i++) {
      core = core.slice(0, -1);
      suffix = ")" + suffix;
    }
    if (!parsedChord(core)) return null;
    found.push({ start: match.index!, text: token, core, prefix, suffix });
  }
  return found.length ? found : null;
}
export function chordSpans(line: string): { start: number; text: string }[] {
  return (chordLine(line) ?? []).map((token) => ({
    start: token.start + token.prefix.length,
    text: token.core,
  }));
}
function inlineLine(
  line: string,
  delta: number,
  flats: boolean,
  transpose: boolean,
): string[] | null {
  const matches = [...line.matchAll(/\[([^\]]+)\]/g)].filter((m) =>
    parsedChord(m[1]),
  );
  if (!matches.length) return null;
  let lyrics = line.slice(0, matches[0].index!);
  const chords: { anchor: number; text: string }[] = [];
  matches.forEach((m, i) => {
    const text = line.slice(
      m.index! + m[0].length,
      matches[i + 1]?.index ?? line.length,
    );
    const chord = transpose ? transposeChord(m[1], delta, flats) : m[1];
    chords.push({ anchor: lyrics.length, text: chord });
    lyrics += text;
  });
  return [...chordRows(chords), lyrics];
}
// Keep the original columns where possible; growing names never add chord rows.
function chordRows(items: { anchor: number; text: string }[]): string[] {
  let row = "";
  for (const item of items) {
    const start = Math.max(item.anchor, row ? row.length + 1 : 0);
    row = row.padEnd(start) + item.text;
  }
  return [row];
}
function legacyLines(
  line: string,
  tokens: Token[],
  lyric: string | undefined,
  delta: number,
  flats: boolean,
): string[] {
  const items: { anchor: number; text: string }[] = [];
  let cursor = 0;
  const annotation = (start: number, end: number) => {
    const raw = line.slice(start, end),
      offset = raw.search(/\S/);
    if (offset >= 0)
      items.push({ anchor: start + offset, text: raw.slice(offset).trimEnd() });
  };
  for (const token of tokens) {
    annotation(cursor, token.start);
    items.push({
      anchor: token.start,
      text:
        token.prefix + transposeChord(token.core, delta, flats) + token.suffix,
    });
    cursor = token.start + token.text.length;
  }
  annotation(cursor, line.length);
  return [...chordRows(items), ...(lyric === undefined ? [] : [lyric])];
}
export function renderChordContent(
  content: string,
  targetKey?: string,
  sourceKey?: string,
): string {
  const original = sourceKey ?? readChordKey(content);
  if (targetKey && !original)
    throw Error("Informe o tom original da cifra antes de mudar o tom.");
  if ((original && !validKey(original)) || (targetKey && !validKey(targetKey)))
    throw Error("Tom inválido.");
  if (
    original &&
    targetKey &&
    original.endsWith("m") !== targetKey.endsWith("m")
  )
    throw Error("Mantenha o modo maior ou menor do tom original.");
  const target = targetKey ?? original;
  const delta =
    original && target
      ? notes[target.replace(/m$/, "")] - notes[original.replace(/m$/, "")]
      : 0;
  const useFlats =
    !!target &&
    (target.includes("b") || ["F", "Dm", "Gm", "Cm", "Fm"].includes(target));
  const lines = content.split("\n").filter((line) => !keyLine.test(line));
  const output: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const inline = inlineLine(
      lines[i],
      delta,
      useFlats,
      !!targetKey && targetKey !== original,
    );
    if (inline) {
      output.push(...inline);
      continue;
    }
    const tokens =
      targetKey && targetKey !== original ? chordLine(lines[i]) : null;
    if (!tokens) {
      output.push(lines[i]);
      continue;
    }
    const next = lines[i + 1];
    const paired =
      next?.trim() &&
      !chordLine(next) &&
      !/^\s*(?:\[|\{|[eBGDAE]\|)/.test(next) &&
      !/^\s*\w+:/.test(lines[i]);
    output.push(
      ...legacyLines(
        lines[i],
        tokens,
        paired ? next : undefined,
        delta,
        useFlats,
      ),
    );
    if (paired) i++;
  }
  return (target ? "Tom: " + target + "\n" : "") + output.join("\n");
}
