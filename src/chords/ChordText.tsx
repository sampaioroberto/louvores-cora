import { Fragment, type ReactNode } from "react";
import { chordSpans } from "./model";
export function ChordText({
  content,
  className = "song-content mono",
}: {
  content: string;
  className?: string;
}) {
  const lines = content.split("\n");
  return (
    <pre className={className}>
      {lines.map((line, i) => {
        let cursor = 0;
        const parts: ReactNode[] = [];
        for (const span of chordSpans(line)) {
          parts.push(line.slice(cursor, span.start));
          parts.push(
            <strong className="chord-symbol" key={span.start}>
              {span.text}
            </strong>,
          );
          cursor = span.start + span.text.length;
        }
        parts.push(line.slice(cursor));
        return (
          <Fragment key={i}>
            {parts}
            {i < lines.length - 1 ? "\n" : ""}
          </Fragment>
        );
      })}
    </pre>
  );
}
