import { beforeAll, afterAll, it, expect } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Client } from "pg";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createSupabaseRepository } from "../../src/backend/supabaseRepository";
import { createAuth } from "../../src/backend/auth";
import { createEventRepository } from "../../src/backend/eventRepository";
let admin: SupabaseClient,
  other: SupabaseClient,
  anon: SupabaseClient,
  service: SupabaseClient,
  db: Client;
let adminId = "",
  otherId = "",
  previousAdmin: string | null = null;
const songId = randomUUID(),
  draftId = randomUUID();
const eventId = randomUUID(),
  eventDraftId = randomUUID(),
  eventSourceId = randomUUID();
const ref = {
  id: songId,
  path: songId + "/original.pdf",
  name: "Arquivo original.pdf",
  mime: "application/pdf",
  size: 8,
};
beforeAll(async () => {
  const url = process.env.ACERVO_TEST_URL!;
  if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname))
    throw Error("Local Supabase required");
  const opts = { auth: { persistSession: false, autoRefreshToken: false } };
  service = createClient(url, process.env.ACERVO_TEST_SERVICE!, opts);
  anon = createClient(url, process.env.ACERVO_TEST_ANON!, opts);
  admin = createClient(url, process.env.ACERVO_TEST_ANON!, opts);
  other = createClient(url, process.env.ACERVO_TEST_ANON!, opts);
  const password = "Local-Test-Password-" + randomUUID();
  const adminEmail = randomUUID() + "@example.test",
    otherEmail = randomUUID() + "@example.test";
  const a = await service.auth.admin.createUser({
    email: adminEmail,
    password,
    email_confirm: true,
  });
  if (a.error) throw a.error;
  adminId = a.data.user.id;
  const b = await service.auth.admin.createUser({
    email: otherEmail,
    password,
    email_confirm: true,
  });
  if (b.error) throw b.error;
  otherId = b.data.user.id;
  db = new Client({ connectionString: process.env.ACERVO_TEST_DB });
  await db.connect();
  previousAdmin =
    (await db.query("select user_id from private.app_admin")).rows[0]
      ?.user_id ?? null;
  await db.query(
    "insert into private.app_admin (singleton,user_id) values (true,$1) on conflict (singleton) do update set user_id=excluded.user_id",
    [adminId],
  );
  const login = await admin.auth.signInWithPassword({
    email: adminEmail,
    password,
  });
  if (login.error) throw login.error;
  const second = await other.auth.signInWithPassword({
    email: otherEmail,
    password,
  });
  if (second.error) throw second.error;
});
afterAll(async () => {
  if (db) {
    await db
      .query("delete from public.events where id=any($1::uuid[])", [
        [eventId, eventDraftId],
      ])
      .catch(() => {});
    await db
      .query("delete from public.songs where id=$1", [eventSourceId])
      .catch(() => {});
    await db
      .query("delete from public.songs where id=any($1::uuid[])", [
        [songId, draftId],
      ])
      .catch(() => {});
    await db
      .query("delete from public.song_originals where id=$1", [songId])
      .catch(() => {});
    await db
      .query("delete from private.app_admin where user_id=$1", [adminId])
      .catch(() => {});
    if (previousAdmin)
      await db
        .query(
          "insert into private.app_admin(singleton,user_id) values(true,$1) on conflict(singleton) do update set user_id=excluded.user_id",
          [previousAdmin],
        )
        .catch(() => {});
    await db.end();
  }
  if (service) {
    if (adminId) await service.auth.admin.deleteUser(adminId);
    if (otherId) await service.auth.admin.deleteUser(otherId);
    await service.storage.from("originals").remove([ref.path]);
  }
});
it("protects event drafts and writes, refreshes published content and rejects invalid updates atomically", async () => {
  const songs = createSupabaseRepository(admin);
  const repo = createEventRepository(admin);
  const source = {
    id: eventSourceId,
    title: "Versão histórica",
    artist: "",
    kind: "lyrics" as const,
    content: "Texto do dia",
    status: "published" as const,
    createdAt: "",
    updatedAt: "",
  };
  await songs.save(source, null);
  const input = {
    id: eventId,
    title: "Cora",
    date: "2026-05-16",
    status: "published" as const,
    songIds: [eventSourceId],
  };
  const saved = await repo.save(input);
  expect(saved.songs[0].content).toBe("Texto do dia");
  await repo.save({ ...input, id: eventDraftId, status: "draft", songIds: [] });
  expect(
    await createEventRepository(anon).getPublished(eventDraftId),
  ).toBeNull();
  expect(await createEventRepository(other).getAdmin(eventDraftId)).toBeNull();
  expect(
    (
      await other.rpc("save_event", {
        p_event: input,
        p_song_ids: [eventSourceId],
      })
    ).error,
  ).not.toBeNull();
  expect(
    (await other.rpc("delete_event", { p_id: eventId })).error,
  ).not.toBeNull();
  await songs.save({ ...source, content: "Texto editado" }, null);
  expect(
    (await createEventRepository(anon).getPublished(eventId))?.songs[0].content,
  ).toBe("Texto editado");
  await songs.deleteSong(eventSourceId);
  expect(
    (await repo.save({ ...input, title: "Cora histórico" })).songs[0].content,
  ).toBe("Texto editado");
  const rejected = await admin.rpc("save_event", {
    p_event: { ...input, title: "Não salvar" },
    p_song_ids: [randomUUID()],
  });
  expect(rejected.error).not.toBeNull();
  expect((await createEventRepository(anon).getPublished(eventId))?.title).toBe(
    "Cora histórico",
  );
  expect(
    (
      await anon.from("events").insert({
        id: randomUUID(),
        title: "Intruso",
        event_date: "2026-01-01",
        status: "draft",
      })
    ).error,
  ).not.toBeNull();
  await repo.remove(eventId);
  expect(await createEventRepository(anon).getPublished(eventId)).toBeNull();
});
it("automatically syncs both event states, preserves ordering and target keys, and never copies drafts", async () => {
  const songs = createSupabaseRepository(admin),
    events = createEventRepository(admin);
  const source = {
    id: eventSourceId,
    title: "Cifra revisada",
    artist: "",
    kind: "chords" as const,
    content: "Tom: C\nC G\nOriginal",
    status: "published" as const,
    createdAt: "",
    updatedAt: "",
  };
  await songs.save(source, null);
  const input = {
    id: eventId,
    title: "Cora",
    date: "2026-12-20",
    status: "published" as const,
    songIds: [eventSourceId],
    songKeys: { [eventSourceId]: { sourceKey: "C", eventKey: "D" } },
  };
  await events.save(input);
  await events.save({ ...input, id: eventDraftId, status: "draft" });
  const revised = {
    ...source,
    title: "Cifra corrigida",
    content: "Tom: E\nE B\nNova revisão",
  };
  await songs.save(revised, null);
  for (const id of [eventId, eventDraftId]) {
    expect((await events.getAdmin(id))?.songs).toEqual([
      expect.objectContaining({
        id: eventSourceId,
        title: revised.title,
        content: revised.content,
        sourceKey: "E",
        eventKey: "D",
      }),
    ]);
  }
  expect(
    await createEventRepository(anon).getPublished(eventDraftId),
  ).toBeNull();
  await songs.save(
    { ...revised, status: "draft", content: "Texto privado" },
    null,
  );
  expect(
    (await createEventRepository(anon).getPublished(eventId))?.songs[0].content,
  ).toBe(revised.content);
  expect(
    (await events.save({ ...input, songKeys: undefined })).songs[0].content,
  ).toBe(revised.content);
  await songs.save({ ...revised, content: "Tom: Em\nEm B7\nMenor" }, null);
  expect((await events.getAdmin(eventId))?.songs[0]).toMatchObject({
    sourceKey: "Em",
    eventKey: "Dm",
  });
  await songs.save(
    { ...revised, kind: "lyrics", content: "Apenas a letra" },
    null,
  );
  const lyric = (await events.getAdmin(eventId))!.songs[0];
  expect(lyric.kind).toBe("lyrics");
  expect(lyric).not.toHaveProperty("sourceKey");
  expect(lyric).not.toHaveProperty("eventKey");
  await songs.deleteSong(eventSourceId);
  expect(
    (await events.save({ ...input, songKeys: undefined })).songs[0].content,
  ).toBe("Apenas a letra");
  await events.remove(eventId);
  await events.remove(eventDraftId);
});
it("backfills stale copies and saves current published versions without changing order", async () => {
  const songs = createSupabaseRepository(admin),
    events = createEventRepository(admin);
  const extraId = randomUUID();
  const source = {
    id: eventSourceId,
    title: "Atual",
    artist: "",
    kind: "chords" as const,
    content: "Tom: E\nE B\nAtual",
    status: "published" as const,
    createdAt: "",
    updatedAt: "",
  };
  const extra = {
    ...source,
    id: extraId,
    title: "Outra",
    kind: "lyrics" as const,
    content: "Outra letra",
  };
  try {
    await songs.save(source, null);
    await songs.save(extra, null);
    const input = {
      id: eventId,
      title: "Cora",
      date: "2026-12-20",
      status: "published" as const,
      songIds: [extraId, eventSourceId],
      songKeys: { [eventSourceId]: { sourceKey: "E", eventKey: "D" } },
    };
    await events.save(input);
    await events.save({ ...input, id: eventDraftId, status: "draft" });
    const stale = [
      {
        id: extraId,
        title: extra.title,
        artist: "",
        kind: "lyrics",
        content: extra.content,
      },
      {
        id: eventSourceId,
        title: "Antiga",
        artist: "",
        kind: "chords",
        content: "Tom: C\nC G\nAntiga",
        sourceKey: "C",
        eventKey: "D",
      },
    ];
    await db.query(
      "update public.events set songs=$1 where id=any($2::uuid[])",
      [JSON.stringify(stale), [eventId, eventDraftId]],
    );
    expect(
      (await events.save({ ...input, songKeys: undefined })).songs[1],
    ).toMatchObject({ content: source.content, sourceKey: "E", eventKey: "D" });
    await db.query(
      "update public.events set songs=$1 where id=any($2::uuid[])",
      [JSON.stringify(stale), [eventId, eventDraftId]],
    );
    await db.query(
      readFileSync(
        "supabase/migrations/202612190001_sync_event_songs.sql",
        "utf8",
      ),
    );
    for (const [id, status] of [
      [eventId, "published"],
      [eventDraftId, "draft"],
    ]) {
      const event = (await events.getAdmin(id))!;
      expect(event).toMatchObject({
        date: "2026-12-20",
        title: "Cora",
        status,
      });
      expect(event.songs.map((s) => s.id)).toEqual([extraId, eventSourceId]);
      expect(event.songs[1]).toMatchObject({
        title: source.title,
        content: source.content,
        sourceKey: "E",
        eventKey: "D",
      });
    }
    await events.save({
      ...input,
      songKeys: {
        [eventSourceId]: {
          sourceKey: "F#",
          eventKey: "D",
          content: source.content,
        },
      },
    });
    await songs.save({ ...source, title: "Só o título mudou" }, null);
    expect((await events.getAdmin(eventId))?.songs[1]).toMatchObject({
      sourceKey: "F#",
      eventKey: "D",
    });
    await songs.save(
      {
        ...source,
        title: "Sem cabeçalho",
        content: "E B\nRevisada sem cabeçalho",
      },
      null,
    );
    expect((await events.getAdmin(eventId))?.songs[1]).toMatchObject({
      sourceKey: "F#",
      eventKey: "D",
    });
  } finally {
    await events.remove(eventId);
    await events.remove(eventDraftId);
    await songs.deleteSong(eventSourceId);
    await songs.deleteSong(extraId);
  }
});
it("does not restore outdated source keys when an already open editor is saved", async () => {
  const songs = createSupabaseRepository(admin),
    events = createEventRepository(admin);
  const source = {
    id: eventSourceId,
    title: "Editor antigo",
    artist: "",
    kind: "chords" as const,
    content: "Tom: C\nC G\nOriginal",
    status: "published" as const,
    createdAt: "",
    updatedAt: "",
  };
  try {
    await songs.save(source, null);
    const stale = {
      id: eventId,
      title: "Cora",
      date: "2026-12-20",
      status: "published" as const,
      songIds: [eventSourceId],
      songKeys: {
        [eventSourceId]: {
          sourceKey: "C",
          eventKey: "D",
          content: source.content,
        },
      },
    };
    await events.save(stale);
    await songs.save({ ...source, content: "Tom: E\nE B\nRevisada" }, null);
    expect(
      (await events.save({ ...stale, date: "2026-12-21" })).songs[0],
    ).toMatchObject({
      sourceKey: "E",
      eventKey: "D",
      content: "Tom: E\nE B\nRevisada",
    });
    await songs.save({ ...source, content: "Tom: Em\nEm B7\nMenor" }, null);
    expect((await events.save(stale)).songs[0]).toMatchObject({
      sourceKey: "Em",
      eventKey: "Dm",
    });
    const legacy = {
      ...stale,
      songKeys: { [eventSourceId]: { sourceKey: "C", eventKey: "D" } },
    };
    expect(
      (
        await admin.rpc("save_event", {
          p_event: legacy,
          p_song_ids: legacy.songIds,
        })
      ).data.songs[0],
    ).toMatchObject({ sourceKey: "Em", eventKey: "Dm" });
  } finally {
    await events.remove(eventId);
    await songs.deleteSong(eventSourceId);
  }
});
it("serializes archive edits with an uncommitted event creation", async () => {
  const songs = createSupabaseRepository(admin),
    events = createEventRepository(admin);
  const observer = new Client({ connectionString: process.env.ACERVO_TEST_DB });
  const source = {
    id: eventSourceId,
    title: "Concorrência",
    artist: "",
    kind: "chords" as const,
    content: "Tom: C\nC G\nOriginal",
    status: "published" as const,
    createdAt: "",
    updatedAt: "",
  };
  let pending: Promise<unknown> | undefined;
  try {
    await observer.connect();
    await songs.save(source, null);
    const pid = (await db.query("select pg_backend_pid() as pid")).rows[0].pid;
    await db.query("begin");
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [
      adminId,
    ]);
    await db.query("set local role authenticated");
    await db.query("select public.save_event($1::jsonb,$2::uuid[])", [
      { id: eventId, title: "Cora", date: "2026-12-20", status: "published" },
      [eventSourceId],
    ]);
    let completed = false,
      blocked = false;
    pending = songs
      .save({ ...source, content: "Tom: E\nE B\nAtualizada em paralelo" }, null)
      .finally(() => {
        completed = true;
      });
    for (let i = 0; i < 100 && !completed && !blocked; i++) {
      blocked = (
        await observer.query(
          "select exists(select 1 from pg_stat_activity where $1::int=any(pg_blocking_pids(pid))) as blocked",
          [pid],
        )
      ).rows[0].blocked;
      if (!blocked && !completed)
        await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(completed || blocked).toBe(true);
    await db.query("commit");
    await pending;
    pending = undefined;
    expect((await events.getAdmin(eventId))?.songs[0].content).toBe(
      "Tom: E\nE B\nAtualizada em paralelo",
    );
  } finally {
    await db.query("rollback");
    if (pending) await pending.catch(() => {});
    await observer.end();
    await events.remove(eventId);
    await songs.deleteSong(eventSourceId);
  }
});
it("stores event keys without editing the source and preserves them through source deletion and reorder", async () => {
  const songs = createSupabaseRepository(admin),
    events = createEventRepository(admin);
  const source = {
    id: eventSourceId,
    title: "Tom preservado",
    artist: "",
    kind: "chords" as const,
    content: "Tom: C\nC G/B\nVerso",
    status: "published" as const,
    createdAt: "",
    updatedAt: "",
  };
  await songs.save(source, null);
  const input = {
    id: eventId,
    title: "Cora",
    date: "2026-12-20",
    status: "published" as const,
    songIds: [eventSourceId],
    songKeys: { [eventSourceId]: { sourceKey: "C", eventKey: "D" } },
  };
  const saved = await events.save(input);
  expect(saved.songs[0]).toMatchObject({
    sourceKey: "C",
    eventKey: "D",
    content: source.content,
  });
  expect((await songs.getAdmin(eventSourceId))?.content).toBe(source.content);
  expect(
    (
      await other.rpc("save_event", {
        p_event: input,
        p_song_ids: input.songIds,
      })
    ).error,
  ).not.toBeNull();
  const bad = await admin.rpc("save_event", {
    p_event: {
      ...input,
      songKeys: { [eventSourceId]: { sourceKey: "C", eventKey: "Am" } },
    },
    p_song_ids: input.songIds,
  });
  expect(bad.error).not.toBeNull();
  await songs.deleteSong(eventSourceId);
  expect(
    (await events.save({ ...input, songKeys: undefined })).songs[0],
  ).toMatchObject({ sourceKey: "C", eventKey: "D", content: source.content });
  expect(
    (await createEventRepository(anon).getPublished(eventId))?.songs[0]
      .eventKey,
  ).toBe("D");
  await events.remove(eventId);
});
it("enforces public read, administrator writes, private drafts, private originals and RPC authorization", async () => {
  const repo = createSupabaseRepository(admin);
  const now = new Date().toISOString();
  const song = {
    id: songId,
    title: "Canção de teste",
    artist: "",
    kind: "lyrics" as const,
    content: "Texto",
    status: "published" as const,
    createdAt: now,
    updatedAt: now,
  };
  await repo.uploadOriginal(
    ref,
    new File(["%PDF-1.7"], "Arquivo original.pdf", { type: "application/pdf" }),
  );
  await repo.save(song, ref);
  await repo.save({ ...song, id: draftId, status: "draft" }, null);
  const publicIds = (
    await createSupabaseRepository(anon).listPublished({
      kind: "lyrics",
      search: "teste",
    })
  ).map((s) => s.id);
  expect(publicIds).toContain(songId);
  expect(publicIds).not.toContain(draftId);
  const changed = await other
    .from("songs")
    .update({ title: "Alterado" })
    .eq("id", songId)
    .select();
  expect(changed.data ?? []).toHaveLength(0);
  expect((await repo.getAdmin(songId))?.title).toBe("Canção de teste");
  expect(
    (
      await anon.from("songs").insert({
        id: randomUUID(),
        title: "Inválido",
        kind: "lyrics",
        content: "Voz",
        status: "published",
      })
    ).error,
  ).not.toBeNull();
  expect(
    (
      await other.rpc("save_song", {
        p_song: { ...song, title: "Ataque" },
        p_original: null,
      })
    ).error,
  ).not.toBeNull();
  expect(
    (await other.rpc("delete_song", { p_id: songId })).error,
  ).not.toBeNull();
  expect(
    (await other.from("songs").select("*").eq("id", draftId)).data,
  ).toEqual([]);
  expect(
    (await anon.storage.from("originals").download(ref.path)).error,
  ).not.toBeNull();
  expect(
    (await other.storage.from("originals").download(ref.path)).error,
  ).not.toBeNull();
  expect(
    (
      await other.storage
        .from("originals")
        .upload(randomUUID() + "/original.pdf", new Uint8Array([1]), {
          contentType: "application/pdf",
        })
    ).error,
  ).not.toBeNull();
  await repo.save({ ...song, title: "Editada" }, ref);
  expect((await repo.getAdmin(songId))?.title).toBe("Editada");
  const deleted = await repo.deleteSong(songId);
  expect(deleted?.path).toBe(ref.path);
  expect(await repo.getAdmin(songId)).toBeNull();
  expect((await repo.listPendingCleanup()).map((r) => r.id)).toContain(songId);
  await repo.removeOriginal(ref);
  expect((await repo.listPendingCleanup()).map((r) => r.id)).not.toContain(
    songId,
  );
});
it("rejects public signup and cannot grant administration through metadata", async () => {
  expect(await createAuth(admin).current()).toBe("admin");
  expect(await createAuth(other).current()).toBe("denied");
  expect(await createAuth(anon).current()).toBe("anonymous");
  const attempt = await anon.auth.signUp({
    email: randomUUID() + "@example.test",
    password: "Another-Test-Password",
  });
  expect(attempt.error).not.toBeNull();
  await other.auth.updateUser({ data: { role: "admin" } });
  const result = await other.rpc("is_admin");
  expect(result.data).toBe(false);
});
