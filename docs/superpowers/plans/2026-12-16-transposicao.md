# Transposição Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans task-by-task.

**Goal:** tom original, tom do evento e alteração pessoal/PDF isolados.
**Architecture:** interpretação e transposição puras no cliente; metadados opcionais nas cópias históricas de cifras; controles compartilhados nas consultas/admin.
**Tech Stack:** React/TypeScript, pdf-lib, Supabase/Postgres, Vitest, Playwright CI/CUA local.
**Spec:** docs/superpowers/specs/2026-12-16-transposicao-design.md

## Global Constraints
- Acervo, textos históricos, ordem, letras e permissões existentes preservados.
- Sem serviço/dependência nova, sem dados fictícios em produção; sem PR.
- Visitante nunca salva metadados. Major/minor preservado. Sem tom declarado, não adivinhar.

## Review Focus
- Linhas de letras/tablaturas confundidas com acordes; preservar texto desconhecido.
- Acordes invertidos/complexos e colisões após transposição.
- Tom pessoal vaza ao evento ou não acompanha PDF completo.
- Retentativa/reordenação apaga tom histórico ou confirma gravação incorreta.
- Código antigo do RPC ignora metadados novos; recusar sucesso inconsistente.

### Task 1: Interpretação, transposição e PDF
Files: src/chords/model.ts; tests/chords/model.test.ts; src/pdf/chords.ts; tests/pdf/chords.test.ts.
Interfaces: readChordKey(content):string|null; setChordKey(content,key):string; renderChordContent(content,targetKey?,sourceKey?):string; transposeChord(chord,semitones,flats):string; keyOptions(sourceKey?):string[].
- [x] RED: maior/menor, inversões/extensões, palavras, tablaturas, inline e legada, alinhamento, repetição e tom ausente.
- [x] Implementar parser e renderização sem alterar origem; integrar PDF para esconder marcação e mostrar tom efetivo.
- [x] GREEN e commit.

### Task 2: Administração e persistência de tons de evento
Files: src/chords/KeySelect.tsx; src/admin/SongFields.tsx; src/events/types.ts/model.ts/EventEditor.tsx; src/backend/eventRepository.ts; migration202612160001_event_keys.sql; tests/events/*; tests/backend/access.integration.test.ts.
Interfaces: EventSong extends PrintSong {sourceKey?:string;eventKey?:string}; EventInput.songKeys?:Record<string,{sourceKey:string|null;eventKey:string|null}>.
- [x] RED: metadados gravados/preservados/retry, conteúdo não alterado; não-admin recusa escrita.
- [x] Original no texto, controle por cifra no evento; RPC valida/aplica somente metadados; reconciliar resposta perdida.
- [x] GREEN SQL/integração local e commit.

### Task 3: Consulta e PDF pessoais
Files: src/chords/ChordView.tsx/useChordKeys.ts; src/catalog/CatalogPage.tsx; src/events/EventSongs.tsx/EventPages.tsx; CSS; testes de componentes; e2e/transposition.spec.ts; README.
- [x] RED: default de evento, escolha pessoal/reset, PDFs individual/completo, acervo e original intactos.
- [x] Implementar controles compartilhados e computar conteúdo só nas cópias de consulta/PDF. Manter fonte constante para não acumular transposição.
- [x] GREEN suite/build, CUA local; revisão independente final e correções RED→GREEN.
- [ ] Migração real, push main sem PR, CI e verificação pública; preservar abas/dados do usuário e encerrar serviços locais.
