# Transposição de cifras

O usuário aprovou os dois usos: administrador define o tom de cada cifra no evento; visitante escolhe outro apenas para a própria consulta e PDF. O acervo preserva a versão original. Execução nesta conversa, revisão independente final e publicação direta sem PR permanecem autorizadas.

## Abordagens e escolha

- Substituir letras no texto: pequeno, mas confunde letra e acordes e desloca alinhamento. Rejeitado.
- Interpretar cifras em uma representação de acordes/posições, aceitando texto tradicional e ChordPro: escolhido. Reaproveita DOCX/PDF e o acervo sem conversão destrutiva. Sem serviços ou dependências novas.
- Exigir recadastro exclusivo em ChordPro: mais rígido; rejeitado para preservar a importação atual.

## Comportamento

- Reconhecer linhas de acordes e acordes inline `[C]palavra`, preservar letras, rótulos, introduções e espaçamento. Renderizar acordes sobre a letra, inclusive após mudar a largura dos nomes.
- Ler tom original de `Tom: C` ou `{key: C}`. Administração permite informar/corrigir esse tom na revisão do conteúdo. Sem adivinhar pelo primeiro acorde. Cifras sem tom continuam legíveis, com transposição indisponível até informar o tom.
- Suportar raízes, sustenidos/bemóis, menores, extensões, diminutos/aumentados e baixo invertido; transpor raiz e baixo e manter o sufixo. Tom de destino mantém modo maior/menor; grafia segue sustenidos/bemóis do destino. Não transpor palavras de letra nem alterar tablaturas, N.C. ou anotações.
- Evento armazena somente metadados `sourceKey`/`eventKey` na cópia da cifra. Fonte/texto histórico permanece intacto. Só o admin pode gravá-los, pelo RPC existente atualizado sem alargar RLS. Reordenação, exclusão de fonte e retry preservam metadados.
- Visita pública começa no tom do evento. Cada visitante pode escolher outro por música e restaurar o tom do evento. Estado apenas em memória do navegador; nenhum RPC de escrita. PDFs individuais e completos refletem essas escolhas pessoais.
- Consulta do acervo usa o tom original como padrão, com a mesma alteração pessoal e PDF da seleção. Letras e seus PDFs não mudam.
- DOCX/PDF continuam como fontes textuais; a revisão e prévia permitem conferir acordes. Transposição não é OCR nem leitura de partitura.

## Persistência e segurança

Tom original do acervo permanece no texto (`Tom: ...`); formato atual e APIs de músicas são preservados. Snapshots de eventos ganham dois campos opcionais; eventos antigos seguem compatíveis. RPC aceita `p_event.songKeys[id]` apenas para cifras selecionadas, valida nomes de tom e mantém metadados antigos quando ausentes. A confirmação de gravação compara também as escolhas de tom, inclusive quando a resposta é perdida. Migração aditiva, sem tocar dados existentes nem usuários. Publicar frontend somente depois de aplicar migração.

## Verificação

Testes de acordes complexos, texto/tablatura, nomes com largura diferente, tons menores, repetição sem deriva, isolamento pessoal, reset, PDFs, evento histórico/retry e RLS. Testes de integração local e E2E no CI. Conferência por CUA sem dados fictícios no projeto real. Revisão independente final, correção de achados importantes e publicação direta.
