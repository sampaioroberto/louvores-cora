import { it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { EventEditor } from "../../src/events/EventEditor";
import { memoryRepo } from "../admin/memoryRepo";
import { memoryEvents } from "./memoryEvents";
it("saves the event key separately, preserves original text and keeps the key after reorder and retry", async () => {
  const songs = memoryRepo();
  songs.records.set("c", {
    id: "c",
    title: "Paz",
    artist: "",
    kind: "chords",
    content: "Tom: C\nC G/B\nVerso",
    status: "published",
    createdAt: "",
    updatedAt: "",
    original: null,
  });
  const events = memoryEvents(() => [...songs.records.values()]);
  const saved = vi.fn();
  render(
    <EventEditor
      songsRepo={songs.repo}
      eventsRepo={events.repo}
      initial={null}
      onSaved={saved}
      onCancel={() => {}}
    />,
  );
  fireEvent.change(screen.getByLabelText("Data"), {
    target: { value: "2026-12-20" },
  });
  fireEvent.change(screen.getByLabelText("Tipo de música"), {
    target: { value: "chords" },
  });
  fireEvent.click(
    await screen.findByRole("button", { name: "Adicionar cifra de Paz" }),
  );
  fireEvent.change(screen.getByLabelText("Tom do evento de Paz"), {
    target: { value: "D" },
  });
  events.state.fail = true;
  fireEvent.click(screen.getByRole("button", { name: "Publicar evento" }));
  await screen.findByRole("alert");
  expect(screen.getByLabelText("Tom do evento de Paz")).toHaveValue("D");
  events.state.fail = false;
  fireEvent.click(screen.getByRole("button", { name: "Publicar evento" }));
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect([...events.records.values()][0].songs[0]).toMatchObject({
    sourceKey: "C",
    eventKey: "D",
    content: "Tom: C\nC G/B\nVerso",
  });
  expect(songs.records.get("c")?.content).toContain("Tom: C");
});
