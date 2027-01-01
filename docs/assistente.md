# Guia do Valley Codex 3.0.0-beta.7

## Diário da Coruja

**Simples** abre a lista de hoje, incluindo pendências. Escreva uma tarefa e pressione Enter. Clique na caixa para concluir, na estrela para fixar no jogo ou no nome para editar ou excluir. Abra **Concluídas** para desfazer. **Ver agenda** mostra as tarefas futuras.

**Avançado** reúne a agenda, os objetivos e o **Planejador**. Use **Nova tarefa** para definir data, repetição e acompanhamento automático. Para mudar de modo, volte a **Hoje**. A escolha fica salva por personagem. As tarefas são as mesmas nos dois modos.

## Navegação e salvamento

- As setas da barra e Alt + ← ou Alt + → percorrem as telas visitadas. **Início** leva aos seis guias.
- Uma consulta local à Coruja mantém o editor aberto. Use o botão na resposta para ver a tela sugerida e a seta de voltar para recuperar o rascunho durante a sessão.
- Se uma consulta local falhar, **Tentar sem internet** mantém o processamento local.
- Revise as datas antes de confirmar o plano. Zero significa hoje e um significa amanhã. São aceitos dias inteiros de 0 até 999.
- Se o Diário estiver cheio, encurte o texto ou libere espaço. Se a gravação ficar sem confirmação, use **Tentar novamente** antes de fechar o painel.
- Salve os ajustes antes de atualizar. Na tela compacta com largura inferior a 405 pixels, a coruja do jogo abre o Diário.

## Como se orientar

O título verde indica a tela aberta. Use **Início** para voltar aos guias ou **Menu** para mudar de ferramenta. Abra **Como usar esta tela?** para ver uma dica sobre a aba atual.

- Em **Buscar na fazenda**, abra **Onde usar** para consultar receitas, obras e tarefas associadas a um item.
- Em **Mapa**, use **Escolher o que mostrar no mapa** para ver as cores dos marcadores e filtrar o que aparece.
- Em **Histórico**, abra **Ver movimentações e produção** no período que quiser consultar.
- Em **Perfil e avisos**, os perfis em verde indicam prioridades favoritas. Clique novamente para voltar à prioridade normal. O limite de sugestões é ajustado separadamente.

## Comece pela manhã

Abra o Codex com F6 ou o atalho configurado. A página inicial mostra o Diário da Coruja, a Perfeição e os guias da Wiki. Use **Planejar com a coruja** para criar um plano local ou revisar um pedido online.

- **Minha fazenda** abre os avisos e sugestões. Use **Ver mais** para ler o restante.
- **Menu** reúne as ferramentas em Organização, Fazenda, Produção e Vale. Clique fora para fechar.
- **Buscar na fazenda** pesquisa os dados locais. A caixa superior consulta a Wiki online. Use Ctrl + L para colocar o cursor nela.
- **Planejar meu dia**, **Estoque**, **Mapa** e **Resumo do dia** ficam em **Minha fazenda**.
- **Coruja do Vale** abre a conversa lateral. Ela começa recolhida para dar espaço ao resumo. A tecla da Coruja continua abrindo a conversa com uma pergunta pronta.
- **Favoritos e recentes** aparece abaixo dos guias quando há páginas salvas ou artigos recentes.

Em **Resumo do dia**, confira o ouro livre, a produção e os prazos. **Planejar meu dia** abre uma lista editável. Use **Hoje** ou **Amanhã** para mudar a data. Para outro dia, informe quantos dias faltam e confira a data ao lado. Só entram no Diário as tarefas confirmadas. O mod não colhe, fabrica, vende nem altera recursos.

Em **Menu → Perfil e avisos**, combine prioridades e ajuste cada categoria. Casual reduz o limite para três e favorece a agenda. O limite e os silenciamentos afetam as recomendações do resumo. Missões e tarefas continuam disponíveis no Diário. **Ocultar até amanhã** oculta uma sugestão até o próximo dia. **Abrir resumo pela manhã** e o aviso das 22h são opcionais. O relatório noturno separa entradas e saídas das remessas ainda por vender.

**Atualizar** pede nova leitura ao jogo. O relógio da faixa indica a hora real da leitura. O calendário mostra a hora do jogo. Após dois minutos o painel sugere conferir os dados. Mudanças de mochila, baús, construções, objetos, terreno, hora e saldo disparam leituras agrupadas enquanto o painel está aberto. O intervalo automático mínimo é 2,5 segundos. Durante edições e simulações, a interface avisa que chegaram dados. Termine a edição e use Atualizar para evitar perder campos. Uma simulação reinicia quando a tela é reconstruída.

## Como ler os indicadores

| Indicador | Interpretação |
| --- | --- |
| Confirmado | Leitura direta do jogo ou registro local |
| Calculado | Soma, diferença ou aplicação de uma regra conhecida |
| Estimado | Cenário com hipóteses, sujeito ao clima, preços e modificações |
| Desconhecido | Falta informação utilizável |
| Recomendação | Sugestão opcional baseada na leitura e nas prioridades |

## Buscar, reservar e planejar

- **Buscar** localiza itens, moradores, receitas, peixes, máquinas, animais, obras e tarefas. Digite parte do nome. A lista de itens mostra até 30 correspondências por consulta. Refine a busca para encontrar outras.
- **Estoque** detalha origem, qualidade, reservas e pendências. Ctrl + tecla da Coruja abre a consulta do item apontado. Os excedentes descontam as reservas cadastradas. Confira usos ainda sem tarefa e variantes agrupadas pelo mesmo ID.
- **Construções** integra planta, pré-requisito, custo, estoque e materiais faltantes. Ao confirmar a tarefa, os recursos ficam reservados até o início da obra ou a remoção da tarefa. O prazo para juntar ouro usa a média líquida recente, quando positiva.
- **Receitas** filtra receitas aprendidas, pendentes e com materiais suficientes. Escolha o número de lotes. O máximo considera itens livres nos depósitos lidos. A cozinha e os ingredientes devem estar acessíveis no jogo. O custo é uma estimativa do valor de venda dos insumos. Receitas desconhecidas não expõem a lista de ingredientes. Alternativas sobrepostas são alocadas em ordem e podem subestimar o máximo. Dependências são diretas.
- **Metas** cria objetivos de saldo e propõe passos para Centro, Museu, Ilha, amizades, vinho e Perfeição. Verifique requisitos especiais de expansões. A meta de saldo inclui as reservas existentes ao criar a tarefa.

## Pessoas e expedições

- **Amizades** ordena aniversários e mostra corações, conversa, presentes na semana e localização. O botão do Diário propõe um lembrete semanal. Por padrão aparecem apenas gostos revelados entre os itens em estoque e eventos vistos. Ao desmarcar o filtro, confira preferências e possíveis eventos por pontos de amizade. Outros pré-requisitos podem impedir o evento.
- **Pesca** cruza condições, estação, registros de captura, receitas conhecidas e conjuntos. As janelas são estimativas. Clima local, isca especial, subáreas e condições de mods podem mudar o resultado.
- **Minas** confere o kit da mochila, sorte, andares sugeridos, pendências de recursos, Guilda e Museu. Os limites do kit são referências ajustáveis na revisão das tarefas.
- **Mapa** representa coordenadas por região. Escolha camadas, clique no ponto ou use a lista de teclado. Os marcadores de baú mostram o conteúdo lido. A pesca é indicada por região. A camada de tarefas usa vínculos de item, construção e morador quando disponíveis. Na fazenda a grade mostra água, vegetação, solo e construções de forma esquemática. Outras regiões usam uma grade simples. Não há cálculo de caminhos. Objetos sobrepostos podem ser selecionados pela lista. Frigoríficos sem posição própria podem aparecer na origem.

## Produção e finanças

- **Estações** compara plantios na estação atual e nas quatro seguintes. O cenário usa rega diária, uma unidade de qualidade comum por colheita, replantio imediato e preços de referência editáveis. Custos de adubo, qualidade, safras extras e restrições da loja ficam fora do cálculo. A projeção termina no último dia da estação escolhida. A calculadora em **Lavoura** continua servindo para plantas já no solo e ciclos que atravessam estações.
- **Produção** compara processamento e venda, ciclos em máquinas livres e expansão hipotética. Só entram conversões com regras reconhecidas. O retorno da criação usa receita informada menos feno sem pasto. O mapa identifica vasos, árvores, alcance de espantalhos e áreas de aspersores.
- **Histórico** agrupa dias por estação ou ano. A barra mostra entradas. Os valores por loja e construtor indicam o menu aberto durante a variação, sem comprovar a origem. Mudanças simultâneas podem se compensar. O crédito noturno já integra o saldo. A estimativa de venda futura fica separada.
- O patrimônio parcial soma dinheiro e estoque cotado. A ociosidade histórica é uma amostra no fechamento. Produção usa diferenças nos contadores que o jogo oferece, sem atribuir toda coleta a um animal específico. Os marcos são os primeiros observados na janela de histórico. Não há reconstrução de dias anteriores.

## Coruja, dados e privacidade

F8 prepara uma pergunta sobre o alvo. A caixa da Coruja funciona localmente por palavras-chave e dados do jogo. Experimente “O que posso vender?”, “O que preparar para o inverno?” ou “Qual presente tenho para a Leah?”. Consultas desconhecidas abrem a busca. **Coruja online** envia o texto revisado a um serviço externo. A Wiki recebe as pesquisas e páginas solicitadas. O planejador online permite editar o conteúdo antes do envio.

O Diário e até 448 dias concluídos de contas ficam em %LOCALAPPDATA%\ValleyCodex\Diaries por fazenda e fazendeiro. A gravação substitui o arquivo e guarda a versão anterior em .bak. Se a leitura detectar JSON inválido, o arquivo é preservado com sufixo .broken e o mod tenta a cópia anterior ou temporária. Sem cópia válida começa um registro vazio. Para restaurar manualmente, feche o jogo e guarde uma cópia da pasta antes de substituir qualquer arquivo.

## Compatibilidade

O painel é único por processo. Em tela dividida, feche o painel do primeiro jogador antes de abrir o do segundo. Consulte **Perfil e avisos** e o log do SMAPI para falhas de leitura. A interface de gestão usa português ou inglês. Os demais idiomas usam o inglês na gestão e a edição correspondente da Wiki quando disponível.
