# Leitura de cifras e sugestão de tom

Pedido: sugerir tom no cadastro de novas cifras, destacar acordes em laranja/negrito e manter a formatação ao transpor para tons com acidentes. Execução nesta conversa, revisão final independente e publicação direta continuam autorizadas.

Diagnóstico: `chordRows` distribui colisões entre várias linhas, trocando a ordem visual e multiplicando linhas. A transposição deve produzir uma única linha de acordes: preservar colunas quando houver espaço e deslocar apenas o necessário quando um nome crescer. Letras e palavras permanecem intactas; não inserir espaços dentro das palavras. Em colisões impossíveis de acomodar na coluna original, o acorde seguinte avança o mínimo necessário.

Reutilizar o reconhecimento conservador de acordes para sugestão e destaque. Sugestão local baseada na distribuição de acordes, tônica, cadências e início/final; retorno ausente quando não houver evidência. Mostrar proposta editável com botão para usar; não substituir tom informado nem gravar automaticamente enquanto o usuário digita. Importações e cadastro manual usam o mesmo formulário. Sinalizar baixa confiança sem bloquear cadastro.

Consulta, prévia administrativa de evento e PDF destacam somente acordes reconhecidos; preservar letras, anotações, tablaturas e espaços. Referência Cifra Club consultada: negrito700 e laranja#ff8822, fonte monoespaçada. Usar laranja#b45309 para maior contraste sobre fundo claro. PDF usa a mesma fonte monoespaçada em negrito para os acordes, com posições medidas pela fonte regular.

Alternativas: IA externa acrescentaria serviço/custo e enviaria cifras; análise local atende o escopo. Posicionamento absoluto permitiria sobreposição de acordes; espaçamento mínimo na mesma linha é legível e funciona também no PDF. Sem alterações de banco ou de músicas reais nesta entrega.
