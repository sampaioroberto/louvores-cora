import { it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { EventSongs } from "../../src/events/EventSongs";
import { CatalogPage } from "../../src/catalog/CatalogPage";
const song = {
  id: "c",
  title: "Paz",
  artist: "",
  kind: "chords" as const,
  content: "Tom: C\nC G/B\nMeu verso",
  status: "published" as const,
  createdAt: "",
  updatedAt: "",
  sourceKey: "C",
  eventKey: "D",
};
it("starts in the event key and applies personal choices to individual and complete PDFs without saving", () => {
  const pdf = vi.fn();
  render(<EventSongs songs={[song]} label="Cifras" onCompose={pdf} />);
  fireEvent.click(
    screen.getByRole("button", { name: "Visualizar cifra de Paz" }),
  );
  expect(screen.getByLabelText("Tom de Paz")).toHaveValue("D");
  fireEvent.change(screen.getByLabelText("Tom de Paz"), {
    target: { value: "E" },
  });
  expect(document.querySelector("pre.song-content")).toHaveTextContent(
    /E B\/D#/,
  );
  fireEvent.click(screen.getByRole("button", { name: "PDF da cifra Paz" }));
  expect(pdf.mock.calls[0][0][0].content).toContain("Tom: E");
  fireEvent.click(screen.getByRole("button", { name: "PDF das cifras" }));
  expect(pdf.mock.calls[1][0][0].content).toContain("Tom: E");
  fireEvent.click(
    screen.getByRole("button", { name: "Restaurar tom do evento" }),
  );
  expect(screen.getByLabelText("Tom de Paz")).toHaveValue("D");
  expect(song.content).toContain("Tom: C");
  expect(song.eventKey).toBe("D");
});
it("uses a personal key in the catalog selection PDF while preserving the archive version", async () => {
  const original = { ...song, eventKey: undefined, sourceKey: undefined };
  const pdf = vi.fn();
  render(
    <CatalogPage
      repository={{
        listPublished: async (q) => (q.kind === "chords" ? [original] : []),
      }}
      onCompose={pdf}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Cifras" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "Visualizar cifra de Paz" }),
  );
  fireEvent.change(screen.getByLabelText("Tom de Paz"), {
    target: { value: "D" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Selecionar Paz" }));
  fireEvent.click(screen.getByRole("button", { name: /Gerar PDF/ }));
  await waitFor(() => expect(pdf).toHaveBeenCalledOnce());
  expect(pdf.mock.calls[0][0][0].content).toContain("Tom: D");
  expect(original.content).toContain("Tom: C");
});
