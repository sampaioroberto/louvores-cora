import { useState } from "react";
import { it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SongFields } from "../../src/admin/SongFields";
import type { SongDraft } from "../../src/catalog/types";
function Form({ content = "" }: { content?: string }) {
  const [value, setValue] = useState<SongDraft>({
    title: "Paz",
    artist: "",
    kind: "chords",
    content,
  });
  return <SongFields value={value} onChange={setValue} contentLabel="Cifra" />;
}
it("suggests on pasted text and applies only after the user accepts", () => {
  render(<Form />);
  fireEvent.change(screen.getByLabelText("Cifra"), {
    target: { value: "C F G C\nVoz autoral" },
  });
  expect(screen.getByText(/Tom sugerido: C/)).toBeVisible();
  expect(screen.getByLabelText("Tom original")).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: "Usar tom C" }));
  expect(screen.getByLabelText("Tom original")).toHaveValue("C");
  expect(screen.getByLabelText("Cifra")).toHaveValue(
    "Tom: C\nC F G C\nVoz autoral",
  );
  fireEvent.change(screen.getByLabelText("Tom original"), {
    target: { value: "D" },
  });
  expect(
    screen.queryByRole("button", { name: /Usar tom/ }),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText("Tom original")).toHaveValue("D");
});
it("suggests for imported text without overriding an existing key", () => {
  const view = render(<Form content={"[Intro] Bb Eb F Bb\nGm Cm F Bb"} />);
  expect(screen.getByRole("button", { name: "Usar tom Bb" })).toBeVisible();
  view.unmount();
  render(<Form content={"Tom: E\nC F G C"} />);
  expect(screen.getByLabelText("Tom original")).toHaveValue("E");
  expect(
    screen.queryByRole("button", { name: /Usar tom/ }),
  ).not.toBeInTheDocument();
});
