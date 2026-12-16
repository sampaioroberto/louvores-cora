# Verificação: sugestão e leitura de cifras

Base ce4e7dd. O problema de formatação foi reproduzido em Consagração ao transpor A→Bb: o algoritmo antigo distribuía acordes crescentes em várias linhas e invertia a ordem visual da introdução. A correção preserva a quantidade de linhas e a ordem; mantém colunas quando há espaço e desloca o próximo acorde o mínimo necessário quando há colisão. Palavras permanecem intactas.

Sugestões são calculadas localmente pelos acordes e suas funções, incluindo inversões, baixos recorrentes e modos maior/menor. O botão Usar confirma a proposta; um tom já declarado nunca é substituído. Baixa confiança pede conferência. Não há envio das cifras a um serviço de IA. As sugestões para as seis cifras de tonalidade clara do acervo foram comparadas com a análise musical anterior, sem alterar registros reais.

Acordes reconhecidos usam negrito700 e laranja#b45309. A referência [Cifra Club](https://www.cifraclub.com.br/aline-barros/consagracao/) foi consultada no navegador (negrito700, laranja#ff8822); a cor adotada aumenta contraste no fundo claro. Consulta pública, revisão de evento e PDF compartilham o mesmo reconhecimento. A fonte monoespaçada em negrito e as coordenadas medidas pela fonte regular mantêm os espaços no PDF.

Regressões RED→GREEN: introdução com acordes crescentes e palavras intactas; sugestão manual/importação e respeito ao tom declarado; spans HTML; operadores RGB e fontes do PDF. A revisão independente identificou menor escrito com `-` interpretado como maior: o teste reproduziu e a correção passou. Foi acrescida também uma progressão com baixo pedal para evitar sugerir C em uma cifra centrada em G; a asserção falha no módulo anterior e passa no atual.

Suite local final: 126 testes unitários/componentes, TypeScript e build aprovados. A conferência CUA local confirmou introdução Bb2 Bb4 Bb2 Bb4 em uma linha, acorde em laranja/negrito e PDF com o mesmo tom e destaque. A prévia usa apenas leitura do acervo público; nenhuma música ou evento foi alterado nesta entrega.

A [validação isolada](https://github.com/sampaioroberto/louvores-cora/actions/runs/49800906095) aprovou testes de banco e navegador, incluindo cadastro por sugestão e PDF em Db na tela de 390 px. A publicação executa novamente a suite com as correções finais de inferência.

A [publicação final](https://github.com/sampaioroberto/louvores-cora/actions/runs/49801538776) concluiu com sucesso sobre e41cae5: 126 testes unitários/componentes, quatro de integração, oito verificações SQL e 12 cenários de navegador, além de build e deploy. A conferência pública por CUA confirmou Consagração em Bb com 98 linhas (mesma quantidade que a origem com cabeçalho), introdução em ordem, negrito/laranja, prévia e download do PDF. Nenhuma escrita no acervo ou nos eventos de produção foi realizada.
