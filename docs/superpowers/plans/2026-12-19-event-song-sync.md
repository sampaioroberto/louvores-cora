# Event Song Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** eventos acompanham automaticamente revisões publicadas do acervo.
**Architecture:** helper puro compartilha política de metadados no banco/seleção; trigger sincroniza cópias em transação e backfill corrige eventos existentes. RPC salva a versão pública atual.
**Tech Stack:** Postgres/Supabase, TypeScript, Vitest, CI/CUA.
**Spec:** docs/superpowers/specs/2026-12-19-event-song-sync-design.md

## Global Constraints
- Preservar IDs, ordem, seleção, datas e status dos eventos.
- Apenas conteúdo publicado pode atualizar uma cópia pública; exclusão/despublicação preservam última cópia.
- Sem privilégios novos sobre tabelas ou funções definer; sem dados fictícios em produção.
- Revisão independente e publicação direta sem PR já autorizadas.

## Review Focus
- Rascunho com conteúdo privado não vaza por trigger ou save_event.
- Tom original novo usa a base correta, mantendo alvo e modo coerentes.
- Título alterado não apaga correção de sourceKey do evento.
- Fallback após exclusão e ordem de múltiplas músicas permanecem.
- Backfill atualiza só diferenças e não acrescenta músicas aos eventos.

### Task 1: Sincronização automática
Files: src/events/model.ts; tests/events/model.test.ts; supabase/migrations/202612190001_sync_event_songs.sql; tests/backend/access.integration.test.ts.
- [x] RED: evento existente recebe revisão pública; original novo e tom alvo, tipo, privacidade, ordem, fallback após exclusão.
- [x] GREEN: helper/trigger/backfill e RPC preferindo origem publicada; modelo frontend com mesma política.
- [x] Suite unitária, integração e SQL locais; commit.

### Task 2: Revisão e publicação
Files: README.md; docs/event-song-sync-verification.md; e2e/transposition.spec.ts.
- [x] E2E editar cifra do acervo após criar evento e confirmar consulta/PDF atualizados com tom do evento.
- [x] Revisão independente, correções RED/GREEN, build e CI completo.
- [x] Aplicar migração real, conferir sincronização sem alterar ordem/tons/datas/status, publicar sem PR e verificar site.
