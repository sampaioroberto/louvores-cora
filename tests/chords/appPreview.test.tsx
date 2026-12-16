import { it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
const loading = vi.hoisted(() => {
  let resolve!: () => void;
  const ready = new Promise<void>((r) => (resolve = r));
  return { ready, resolve };
});
vi.mock("../../src/app/config", () => ({
  readConfig: () => ({ mode: "demo" }),
}));
vi.mock("../../src/catalog/demoRepository", () => ({
  createDemoRepository: () => ({
    listPublished: async (q: { kind: string }) =>
      q.kind === "chords"
        ? [
            {
              id: "c",
              title: "Paz",
              artist: "",
              kind: "chords",
              content: "Tom: C\nC G\nVerso",
              status: "published",
              createdAt: "",
              updatedAt: "",
            },
          ]
        : [],
  }),
}));
vi.mock("../../src/pdf/PdfComposer", async () => {
  await loading.ready;
  return {
    PdfComposer: ({ onClose }: { onClose: () => void }) => (
      <button onClick={onClose}>Fechar prévia</button>
    ),
  };
});
import { App } from "../../src/app/App";
it("keeps the chosen key and the event visible while loading the first PDF preview", async () => {
  history.replaceState(null, "", "#/events/visita-exemplo");
  render(<App />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Visualizar cifra de Paz" }),
  );
  fireEvent.change(screen.getByLabelText("Tom de Paz"), {
    target: { value: "D" },
  });
  fireEvent.click(screen.getByRole("button", { name: "PDF das cifras" }));
  expect(screen.getByLabelText("Tom de Paz")).toBeVisible();
  await act(async () => loading.resolve());
  fireEvent.click(await screen.findByRole("button", { name: "Fechar prévia" }));
  expect(screen.getByLabelText("Tom de Paz")).toHaveValue("D");
});
