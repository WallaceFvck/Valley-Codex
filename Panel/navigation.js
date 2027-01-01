(()=>{
 const {t}=planner;
 const groups=[
  [t('Organização','Organize'),[
   ['journal',t('Diário','Diary')],['agenda',t('Agenda','Schedule')],[0,t('Resumo do dia','Daily report')],
   ['assistant',t('Planejador','Planner')],[10,t('Metas','Goals')],[11,t('Perfil e avisos','Profile & alerts')]]],
  [t('Fazenda','Farm'),[
   ['agriculture',t('Lavoura','Crops'),'crops'],[6,t('Estações','Seasons')],['animals',t('Animais','Animals')],
   ['stock',t('Estoque e reservas','Stock & holds')],['build',t('Construções','Buildings')]]],
  [t('Produção','Production'),[
   ['machines',t('Máquinas','Machines')],[7,t('Simular produção','Simulate production')],[5,t('Receitas','Recipes')],
   ['economy',t('Economia','Economy')],[8,t('Histórico','History')]]],
  [t('Vale','Valley'),[
   [9,t('Mapa','Map')],[2,t('Amizades','Friends')],[3,t('Pesca','Fishing')],[4,t('Minas','Mines')],
   ['center',t('Centro Comunitário','Community Center')],['museum',t('Museu','Museum')]]]
 ];
 // Reuse the section links across screens. Only the current navigation callback changes.
 let cachedMenu,visit;
 function mount(host,{el,box,btn,action,open,farm}){
  visit=id=>typeof id==='number'?open(id):action(id);
  const bar=box(host,'codex-bar');
  if(!cachedMenu)cachedMenu=buildMenu(el,box,btn,bar);
  cachedMenu.open=false;
  bar.append(cachedMenu);
  btn(bar,t('Buscar na fazenda','Search farm'),()=>{
   open(1);
   host.querySelector('.adv-page input:not([type=checkbox])')?.focus({preventScroll:true});
  },'farm-search',t('Pesquisar itens, pessoas e receitas','Find items, people and recipes'));
  if(farm)bar.prepend(btn(bar,'‹ {{1}}',()=>window.codexHome(),'farm-home'));
  return bar;
 }
 function buildMenu(el,box,btn,bar){
  const menu=el(bar,'details',null,'module-menu');
  const trigger=el(menu,'summary','Menu');
  const panel=box(menu,'module-grid');
  for(const [title,links] of groups){
   const column=box(panel,'module-group');
   el(column,'h3',title);
   for(const [id,label,cls] of links)btn(column,label,()=>{
    menu.open=false;
    visit(id);
   },'farm-'+(cls||id));
  }
  menu.onkeydown=e=>{
   if(e.key==='Escape'){e.stopPropagation();menu.open=false;trigger.focus()}
  };
  menu.onfocusout=e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false};
  return menu;
 }
 document.addEventListener('pointerdown',e=>{
  const menu=document.querySelector('.module-menu[open]');
  if(menu&&!menu.contains(e.target))menu.open=false;
 });
 const guide=[
  t('Marque cada tarefa ao terminar. A estrela mantém a tarefa visível durante o jogo.','Check off finished tasks. Star a task to see it in game.'),
  t('As tarefas em aberto aparecem por data. Clique no nome para mudar o dia.','Open tasks are grouped by date. Click a name to change its date.'),
  t('Dê o mesmo objetivo a várias tarefas para acompanhar o grupo aqui.','Give tasks the same goal to track them together here.'),
  t('Veja o que você já fez, agrupado pelo dia de conclusão.','Review finished tasks by completion date.'),
  t('Escolha um objetivo. Revise as sugestões antes de adicioná-las ao Diário.','Pick a goal and review suggestions before adding them to the diary.'),
  t('Escolha se quer ver tarefas durante o jogo e quantas cabem na tela.','Choose whether to show tasks in game and how many to display.'),
  t('Confira o que regar ou colher. Simule um plantio para ver se dá tempo de colher.','Check what needs watering or harvesting. Try a planting date to see if the crop will be ready in time.'),
  t('Livre é o que sobra depois das reservas. Reservar ajuda a planejar e não bloqueia itens no jogo.','Free means what remains after reservations. Reservations help you plan and do not lock items in game.'),
  t('Veja quem precisa de carinho ou comida. A estimativa de feno considera um por animal por dia, sem pasto.','Check who needs petting or feeding. Hay estimates assume one per animal per day without grazing.'),
  t('Recolha os produtos das máquinas prontas. Os tempos de espera são estimativas.','Collect output from ready machines. Wait times are estimates.'),
  t('Confira as entradas e saídas de ouro. O valor das remessas é uma previsão.','Review gold earned and spent. Shipping value is an estimate.')
 ];
 const advisorGuide=[
  t('Use Manhã para planejar. Em Fim do dia, confira o que ficou pendente e a previsão para amanhã.','Use Morning to plan. In Evening, review pending tasks and tomorrow’s forecast.'),
  t('Digite parte do nome de um item, receita ou pessoa da fazenda.','Type part of an item, recipe or villager name.'),
  t('Procure o morador e confira os presentes antes de sair da fazenda.','Find a villager and check gifts before leaving the farm.'),
  t('Confira o local, o horário e o clima. Mesmo nas condições certas, a captura depende da sorte.','Check location, time and weather. A match does not guarantee a catch.'),
  t('Confira o que levar e em quais andares procurar minério.','Check what to pack and where to find ore.'),
  t('Escolha a receita e a quantidade para ver quais ingredientes faltam.','Choose a recipe and quantity to see which ingredients are missing.'),
  t('Compare os cultivos pelo tempo que falta até a mudança de estação.','Compare crops based on the time left in the season.'),
  t('Informe os custos e a receita para estimar o retorno. Depois, compare as máquinas disponíveis.','Enter costs and revenue to estimate payback, then compare available machines.'),
  t('Compare os dias registrados. Dias sem registro não indicam produção zero.','Compare recorded days. Missing records do not mean zero production.'),
  t('Escolha uma região e abra os filtros. A cor de cada opção identifica seus pontos no mapa.','Pick a region and open the filters. Each label color matches its markers.'),
  t('Escolha o que quer alcançar e acompanhe quanto ainda falta.','Choose a target and track how much is left.'),
  t('Ajuste as prioridades para escolher quais sugestões aparecem primeiro.','Set priorities to choose which suggestions appear first.')
 ];
 const sections={
  animals:guide[8],machines:guide[9],economy:guide[10],items:guide[7],plots:guide[6],
  held:t('Abra um item para liberar uma reserva pessoal. As reservas de tarefas acabam quando você conclui ou exclui a tarefa.','Open an item to release a personal hold. Task holds end when you finish or remove the task.'),
  build:t('Escolha a construção para ver o que falta. Leve os materiais dos baús ao construtor.','Choose a building to see missing supplies. Take the materials from storage to the builder.'),
  calc:t('Escolha a semente e o dia de plantio. O custo inclui apenas sementes que faltam.','Choose a seed and planting day. Only missing seeds count towards cost.')
 };
 function header(host,el,top,date,section,view){
  const strip=el(host,'div',null,'context-strip');
  el(strip,'span',date,'meta context-date');
  const panel=el(strip,'details',null,'screen-guide');
  el(panel,'summary',t('Como usar esta tela?','How do I use this screen?'));
  const body=el(panel,'div');
  const change=(id,label)=>{
   if(label)top.querySelector('h2').textContent=label;
   const hint=id===11?advisorGuide[view]:sections[id]||guide[id];
   panel.hidden=!hint;
   panel.open=false;
   body.textContent=hint||'';
  };
  change(section);
  return change;
 }
 window.codexNavigation={mount,header};
})();
