# Verificação da sincronização de eventos

O usuário substituiu o congelamento histórico por atualização automática, sem botão. Publicar uma revisão no acervo atualiza título, tipo, artista e conteúdo das músicas já escolhidas nos eventos. Não acrescenta músicas nem muda seleção, ordem, data ou status. Rascunhos privados não substituem as cópias públicas; exclusão/despublicação mantém a última versão publicada.

Um helper puro e sem privilégios elevados concilia os metadados de tom. Se o tom original mudar, a transposição passa a usar a nova origem, mantendo a nota alvo escolhida para o evento e acompanhando o modo maior/menor. Mudanças apenas de título ou revisões sem cabeçalho preservam correções manuais da origem.

A revisão independente encontrou duas falhas reproduzidas por regressões: um editor antigo podia restaurar sourceKey desatualizado; uma inclusão de evento não confirmada podia perder a revisão concorrente da música. Ambas falharam antes da correção e passaram depois. O editor agora envia o texto-base com os tons para detectar revisões antigas, e o banco bloqueia as músicas em ordem de ID antes de bloquear o evento. Clientes antigos preservam uma origem conhecida em vez de sobrescrevê-la. A interface também deixou de prometer congelamento dos textos.

Verificação local: 129 testes unitários/componentes, oito de integração real e 12 verificações SQL/RLS, além de TypeScript e build de produção. A integração inclui replay da migração sobre cópias antigas, preservação de ordem/tons, rascunhos, mudanças de modo/tipo, exclusão, editor antigo, resposta perdida e criação concorrente em duas conexões reais. Nenhum dado fictício foi enviado a produção.

O cenário de navegador revisa uma cifra no acervo depois de criar o evento e confirma o texto atualizado no evento e no PDF, mantendo o tom alvo e a escolha pessoal. A validação e a migração de produção são registradas ao concluir a publicação.

A [validação completa](https://github.com/sampaioroberto/louvores-cora/actions/runs/50520988808) aprovou a versão9855ab1: 129 testes unitários/componentes, oito de integração, 12 verificações SQL e 12 cenários de navegador. A migração foi aplicada no Supabase de produção em transação, com verificações de integridade. Foram sincronizados os três eventos; as 16 músicas permaneceram inalteradas, assim como IDs/seleção/ordem/datas/status e notas alvo dos eventos. A consulta que antes encontrava dez cópias com conteúdo antigo passou a retornar zero diferenças. RLS permanece ativo. Publicação da interface em andamento.
