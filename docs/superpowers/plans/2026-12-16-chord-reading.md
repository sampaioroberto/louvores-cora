# Chord Reading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** sugerir tom, destacar acordes e preservar linhas na transposição.
**Architecture:** reconhecimento compartilhado no cliente, sugestão determinística local, renderização segura por spans; PDF aplica fonte/cor por trecho sem reformatar o texto.
**Tech Stack:** React/TypeScript, Vitest, pdf-lib, CUA local e Playwright CI.
**Spec:** docs/superpowers/specs/2026-12-16-chord-reading-design.md

## Global Constraints
- Sem dependências ou banco novo, sem modificar acervo real.
- Letras, palavras, tablaturas, ordem dos acordes e quebras preservadas.
- Sugestão é proposta: confirmação pelo botão Usar e revisão existente antes de publicar.
- Publicação direta sem PR; revisão independente final.

## Review Focus
- Colisões de nomes maiores não devem criar linhas nem inverter acordes.
- Texto de letra não pode ser reconhecido como acorde por substring.
- Sugestão não substitui escolha manual ou tom já declarado; importações também exibem proposta.
- Maior/menor relativos e progressões com mudanças internas podem ter baixa confiança.
- Fonte em negrito no PDF deve manter colunas e limites de página.

### Task 1: Formatação na transposição
Files: src/chords/model.ts; tests/chords/model.test.ts; tests/pdf/chords.test.ts.
- [ ] RED para introdução A2 A4 e progressão C D com nomes maiores, uma única linha, sem alterar palavras.
- [ ] GREEN com uma linha, espaçamento mínimo e colunas originais quando possível. Suite e commit.

### Task 2: Sugestão local
Files: src/chords/model.ts; src/chords/infer.ts; src/admin/SongFields.tsx; tests/chords/infer.test.ts; tests/chords/suggestion.test.tsx.
Interfaces: chordSpans(line):{start:number;text:string}[]; suggestChordKey(content):{key:string;confidence:'high'|'low'}|null.
- [ ] RED: C/G/A/Am/Bb, inversões/extensões, texto sem acordes e ambiguidade; formulário sugere sem gravar, aceita proposta, respeita tom existente.
- [ ] GREEN algoritmo por função harmônica e ação explícita Usar. Suite e commit.

### Task 3: Destaque e publicação
Files: src/chords/ChordText.tsx; src/chords/ChordView.tsx; src/events/EventEditor.tsx; src/app/styles.css; src/pdf/chords.ts; tests/chords/highlight.test.tsx; tests/pdf/chords.test.ts; e2e/transposition.spec.ts; README.
- [ ] RED: HTML real destaca apenas acordes; PDF mantém palavras/coordenadas e distingue acordes pela fonte/cor.
- [ ] GREEN componente com spans seguros e segmentos PDF. Teste navegador CI para sugestão, bemóis e PDF; CUA visual local.
- [ ] Revisão independente, correções RED/GREEN, suite/build/CI/deploy e conferência pública.
