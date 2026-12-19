# Eventos acompanham o acervo

O usuário pediu que editar uma música no acervo atualize os eventos automaticamente, sem botão. Isso substitui a decisão anterior de congelar o conteúdo histórico. Vale para eventos publicados e rascunhos existentes e novos.

Sincronizar por ID, preservando seleção e ordem. Atualizar título, artista, tipo e conteúdo somente a partir de músicas publicadas. Rascunhos do acervo não podem vazar para eventos públicos. Se uma música for retirada de publicação ou excluída, manter sua última versão pública no evento.

O tom escolhido no evento permanece. Se o tom original declarado no texto mudar, atualizar sourceKey para que a transposição use a base correta. Se mudar entre maior e menor, manter a nota alvo e acompanhar o modo da cifra (D→Dm, por exemplo). Sem novo tom declarado, conservar a informação anterior. Uma alteração apenas de título mantém a correção de sourceKey feita no evento.

Escolha: sincronização transacional no banco por trigger após alterações de músicas publicadas. Evita consultas adicionais e garante que API e PDFs leiam o mesmo conteúdo. Backfill sincroniza eventos existentes. save_event também prefere a versão publicada atual, com fallback para a cópia se a origem não estiver pública. Permissões e RLS permanecem; helpers são invoker, sem consultas privilegiadas. Helper puro de JSON não expõe dados.

O frontend mantém sua interface. O modelo de seleção passa a preferir músicas publicadas atuais quando o catálogo é recarregado. Não há atualização de uma aba já aberta em tempo real; a consulta/refresco de página recebe a versão nova.

Validação: integração local para atualização, ordem, tons, modo, privacidade, exclusão e salvamento; SQL/RLS; revisão independente e CI completo antes de aplicar a migração real. Em produção, nenhuma música nova ou alteração de conteúdo será criada: apenas sincronização dos eventos com o acervo já publicado, conforme autorizado.

A revisão acrescentou dois cuidados: o editor envia o conteúdo-base com os tons para não restaurar a origem de uma versão antiga, e o RPC bloqueia as músicas em ordem de ID antes do evento para serializar inclusões e revisões concorrentes. As duas regressões foram reproduzidas e verificadas com o banco local real.
