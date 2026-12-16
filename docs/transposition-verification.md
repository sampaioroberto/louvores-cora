# Verificação da transposição

Data: 16/12/2026. Base: 49a9974. Implementação: 26cdaff.

O acervo mantém o texto e o tom original. Cada cópia de cifra no evento pode guardar `sourceKey` e `eventKey`; a escolha pessoal existe apenas na memória da consulta e é aplicada às cópias enviadas para o PDF. O RPC mantém as permissões existentes e rejeita metadados inválidos. O cliente confere a resposta para não confirmar tons ignorados por um servidor antigo.

Foram aprovados 108 testes unitários e de componentes e a compilação de produção com a configuração pública do projeto. No Supabase local, passaram quatro testes de integração e oito verificações SQL, incluindo bloqueio de outra conta, preservação histórica e rejeição atômica de modo incompatível. Não foram criados dados de teste em produção.

A conferência local pelo navegador CUA salvou uma cifra com origem C e evento D, mudou a consulta para E e conferiu a prévia e o download do PDF em E. Fechar a primeira prévia mantém o tom pessoal. A restauração retorna ao tom do evento. A primeira abertura do PDF tinha um `Suspense` compartilhado com a rota; ele foi separado e a regressão passou após falhar antes da correção.

A revisão independente encontrou duas falhas: nomes de acordes mais longos podiam inserir espaços nas palavras, e anotações como `(2x)` impediam reconhecer a linha de acordes. As regressões falharam antes das correções e passaram depois. Colisões agora usam outra linha de acordes, preservando as palavras. O revisor verificou as correções e o isolamento da prévia, sem bloqueadores restantes.

Limites: a interpretação aceita acordes acima da letra e marcação inline como `[C]`, com inversões e extensões usuais. Não interpreta imagens ou partituras. Notações desconhecidas e tablaturas são preservadas. Uma cifra sem tom original continua legível; a administração precisa informar esse tom para habilitar a transposição. Maior e menor não são intercambiados.

A [validação completa no GitHub Actions](https://github.com/sampaioroberto/louvores-cora/actions/runs/49792385811) passou sobre 26cdaff: 108 testes unitários/componentes, quatro de integração, oito verificações SQL e 12 cenários de navegador, incluindo transposição e PDF em viewport de 390 px.

A migração `202612160001_event_keys.sql` foi aplicada no Supabase de produção pelo SQL Editor após o login do proprietário. As 14 músicas e os dois eventos mantiveram contagens e fingerprints idênticos antes/depois. RLS permaneceu habilitado; a função atualizada conserva `security invoker` e a verificação de administrador. Publicação concluída em https://sampaioroberto.github.io/louvores-cora/.

Na conferência do acervo real, uma introdução usava `[Intro]` junto dos acordes. O deploy foi interrompido antes da publicação para corrigir a identificação de seções conhecidas, incluindo `[Refrão 1]`. A regressão falhou antes da correção e os 109 testes locais passaram depois; rótulos desconhecidos continuam preservados.

A revisão complementar identificou uma regressão em progressões como `[C G]`; o agrupamento foi restringido aos rótulos conhecidos. A nova asserção falhou antes da correção e passou depois. Revisão final sem bloqueadores, suite109/109 e build de produção aprovados. O cenário de navegador também inclui introdução na cifra.

A [publicação final](https://github.com/sampaioroberto/louvores-cora/actions/runs/49796331725) aprovou 109 testes unitários/componentes, quatro de integração, oito verificações SQL e 12 cenários de navegador sobre aea09e1, além de build e deploy. A conferência pública por CUA confirmou o acervo e o evento existente, a indicação de tom original ausente, a prévia de cinco páginas para as quatro cifras do evento e o download concluído. Nenhuma música ou evento de produção foi alterado durante a conferência. A troca de tom com origem conhecida foi validada no ambiente isolado e no CI; cifras antigas precisam declarar o tom original antes de usar esse controle.
