(()=>{
 const {t,norm}=planner;
 const fmt=n=>Number(n).toLocaleString(document.documentElement.lang);
 const gold=n=>fmt(n)+'g';
 const date=projects.calendar;
 const sum=(list,fn)=>list.reduce((acc,x)=>acc+fn(x),0);
 function duration(n){
  const days=Math.floor(n/1440),hours=Math.floor(n%1440/60),minutes=n%60;
  return [days?days+'d':'',hours?hours+'h':'',minutes?minutes+'min':''].filter(Boolean).join(' ');
 }
 function eta(c,m){
  if(m.state!=='busy'||m.cask||!m.minutes)return null;
  const total=Math.floor(c.time/100)*60+c.time%100+Math.ceil(m.minutes/10)*10;
  const day=c.today+Math.floor((total-120)/1440);
  const clock=total%1440;
  const overnight=clock>=120&&clock<360;
  return {day,time:overnight?600:(clock<120?2400:0)+Math.floor(clock/60)*100+clock%60,overnight};
 }
 function herd(c){
  const {animals,rooms,hay,trough}=c.operations;
  const count=animals.length;
  return {count,days:count?Math.floor((hay+trough)/count):null,
   care:animals.filter(x=>!x.pet&&!x.auto),empty:animals.filter(x=>!x.fullness),
   products:animals.filter(x=>x.produce),loose:sum(rooms,x=>x.loose+x.grabbed),
   cold:rooms.filter(x=>x.count&&!x.heater&&(c.season==='winter'||c.season==='fall'&&c.day>=22))};
 }
 function finance(c,period='day',book=stockroom.ledger(c)){
  const o=c.operations;
  const start=period==='week'?c.today-6:period==='season'?c.today-c.today%28:c.today;
  const rows=o.accounts.filter(x=>x.day>=start&&x.day<=c.today).sort((a,b)=>b.day-a.day);
  const income=sum(rows,x=>x.income),spent=sum(rows,x=>x.spent);
  const stock=(c.goals?.prices||[]).map(x=>{
   const e=book.entries.get(x.key);
   const qty=sum((e?.free||[]).filter(s=>s[1]===x.quality),s=>s[0]);
   return {...x,qty,total:qty*x.price};
  }).sort((a,b)=>b.total-a.total);
  const harvest=agriculture.read(c).filter(x=>!x.loss&&x.left<=6&&c.goals?.cropPrices?.[x.key]!=null);
  return {rows,income,spent,net:income-spent,book,stock,stockValue:sum(stock,x=>x.total),
   bin:sum(o.bin,x=>x.value),ready:sum(o.machines,x=>x.value),harvest,
   estimate:sum(harvest,x=>x.count*c.goals.cropPrices[x.key])};
 }
 function compare(item,byDay){
  return item.options.map(x=>({...x,extra:x.price-item.price,daily:Math.round((x.price-item.price)*1440/x.minutes)}))
   .sort((a,b)=>byDay?b.daily-a.daily:b.extra-a.extra);
 }
 function actions(c){
  const o=c.operations;
  if(!o)return [];
  const a=herd(c),tasks=[];
  const add=(title,detail,section,priority,alert=true)=>tasks.push({title,detail,section,priority,alert});
  if(a.empty.length){
   const names=a.empty.slice(0,2).map(x=>x.name).join(', ')+(a.empty.length>2?' +'+(a.empty.length-2):'');
   add(t('Conferir alimentação de ','Check feed for ')+names,t('Confira se há feno no cocho ou grama no pasto.','Check for hay in the trough or grass outside.'),'animals',2);
  }
  if(a.days!==null&&a.days<=3){
   const time=a.days===0?t('menos de um dia','less than a day'):a.days===1?t('um dia','one day'):a.days+t(' dias',' days');
   add(t('Repor feno','Restock hay'),t('Sem pasto, o feno dura ','Without grazing, hay lasts ')+time+'.','animals',3);
  }
  if(a.cold.length)add(t('Conferir aquecedores','Check heaters'),a.cold.map(x=>x.place).join(', '),'animals',4);
  if(a.care.length)add(t('Fazer carinho • ','Pet animals • ')+a.care.length,a.care.slice(0,3).map(x=>x.name).join(', '),'animals',6);
  if(a.products.length||a.loose)add(t('Recolher produtos dos animais','Collect animal products'),
   t('No animal • ','On animals • ')+a.products.length+t('   |   No abrigo • ','   |   In housing • ')+a.loose,'animals',6,false);
  const ready=o.machines.filter(x=>x.state==='ready');
  if(ready.length)add(t('Recolher produtos das máquinas','Collect machine output')+' ('+ready.length+')',
   [...new Set(ready.map(x=>x.name))].slice(0,3).join(', '),'machines',7,false);
  return tasks;
 }
 function render(host,c,section,{el,box,btn,select,field,review,back,target}){
  const o=c.operations;
  const top=box(host,'top');
  btn(top,'‹ '+t('Início','Home'),back,'ops-home');el(top,'h2',t('Minha fazenda','My farm'));
  if(!o){box(host,'warning',t('Reabra o Codex para atualizar a fazenda.','Reopen the Codex to refresh farm data.'));return}
  const change=codexNavigation.header(host,el,top,date(c.today)+' • '+Math.floor(c.time/100)+'h'+String(c.time%100).padStart(2,'0'));
  const tabs=box(host,'ag-tabs stock-tabs'),buttons=new Map();
  for(const [id,label] of [['animals',t('Animais','Animals')],['machines',t('Máquinas','Machines')],['economy',t('Economia','Economy')]]){
   buttons.set(id,btn(tabs,label,()=>show(id),'ops-'+id));
  }
  const page=box(host,'ag-panel ops-page');
  function stats(p,values){
   const line=box(p,'ag-stats');
   for(const [n,label] of values){
    const stat=box(line,'ag-stat');el(stat,'strong',n);el(stat,'span',label);
   }
  }
  function row(p,title,detail,right='',cls=''){
   const line=box(p,'ops-row '+cls);
   const body=box(line,'');el(body,'strong',title);el(body,'div',detail);
   if(right)el(line,'span',right);
   return line;
  }
  function follow(group){
   const list=actions(c).filter(x=>x.section===group&&!c.state.tasks.some(y=>!y.done&&norm(y.title)===norm(x.title)));
   if(list.length)btn(page,t('Revisar tarefas','Review tasks')+' ('+list.length+')',()=>review(list.map(x=>({
    title:x.title,hint:x.detail,day:c.today,kind:'',goal:1,key:'',project:buttons.get(group).textContent
   }))), 'primary ops-review');
  }
  function show(id){
   if(id!==section)target=null;
   change(id,buttons.get(id).textContent);
   page.replaceChildren();
   for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(key===id));
   if(id==='animals')animals();else if(id==='machines')machines();else economy();
  }
  function animals(){
   const a=herd(c);
   stats(page,[[a.count,t('Animais','Animals')],[a.care.length,t('Sem carinho','Not petted')],[a.products.length+a.loose,t('Para coletar','To collect')],[a.days??'—',t('Dias com feno','Days of hay')]]);
   const band=box(page,'ag-status'+(a.count&&a.days<=3?' blocked':''));
   el(band,'strong',t('Feno nos silos • ','Hay in silos • ')+fmt(o.hay)+' / '+fmt(o.capacity));
   el(band,'div',t('Nos cochos • ','In troughs • ')+o.trough+t('   |   Consumo sem pasto • ','   |   Without grazing • ')+a.count+t(' por dia',' per day'));
   box(page,'sub',t('O cálculo inclui o feno dos cochos. Confira o pasto antes de comprar mais.','Estimate assumes one hay per animal per day, including troughs. Fullness is current. Check pastures before restocking.'));
   for(const room of o.rooms){
    const heat=room.heater?t('Com aquecedor','Heater installed'):t('Sem aquecedor','No heater');
    row(page,room.place+' • '+room.count+'/'+room.capacity,heat+t(' • cocho ',' • trough ')+room.feed+t(' • no chão ',' • on floor ')+room.loose+t(' • coletor ',' • grabber ')+room.grabbed,'',a.cold.includes(room)?'ops-warn':'ops-room');
   }
   if(!a.count){box(page,'empty',t('Nenhum animal de criação encontrado.','No livestock found.'));return}
   follow('animals');
   const line=box(page,'ag-controls');
   const search=field(line,t('Nome, espécie ou abrigo','Name, type or home'),'');
   const filter=select(line,t('Mostrar','Show'),[['all',t('Todos','All')],['care',t('Sem carinho','Not petted')],['empty',t('Com fome','Hungry')],['products',t('Com produto','With product')]],'all');
   if(target)search.value=target.name;
   const list=box(page,'ops-animals-list');
   function update(){
    list.replaceChildren();
    for(const x of (filter.value==='all'?o.animals:a[filter.value])){
     if(target&&search.value===target.name&&x.id!==target.id)continue;
     if(!norm([x.name,x.type,x.home,x.place].join(' ')).includes(norm(search.value)))continue;
     const care=x.pet?t('Carinho feito','Petted'):x.auto?t('Carinho automático','Auto-petted'):t('Falta carinho','Needs petting');
     const tool=x.tool==='Milk Pail'?t('Balde de leite','Milk pail'):x.tool==='Shears'?t('Tesoura','Shears'):x.tool;
     const desc=[x.home,x.home!==x.place?x.place:'',care,x.baby?t('Filhote','Baby'):'',x.produce&&tool].filter(Boolean);
     const item=row(list,x.name+' • '+x.type,desc.join(' • '),x.produce||'',x.fullness?'':'ops-warn');
     if(x.region)btn(item,t('Mapa','Map'),()=>openAdvisor(9,x.region+'|'+x.x+'|'+x.y));
     el(item.firstChild,'div',t('Amizade ','Friendship ')+x.friendship+'/1000 • '+t('Humor ','Mood ')+Math.round(x.happiness*100/255)+'% • '+t('Saciedade ','Fullness ')+Math.round(x.fullness*100/255)+'%');
    }
    if(!list.childElementCount)box(list,'empty',t('Nenhum animal neste filtro.','No matching animals.'));
   }
   filter.onchange=search.oninput=update;update();
  }
  function machines(){
   const list=o.machines.slice().sort((a,b)=>['ready','busy','idle'].indexOf(a.state)-['ready','busy','idle'].indexOf(b.state)||a.minutes-b.minutes);
   const labels={ready:t('Prontas','Ready'),busy:t('Produzindo','Working'),idle:t('Livres','Idle')};
   stats(page,[[list.length,t('Máquinas','Machines')],...Object.keys(labels).map(k=>[list.filter(m=>m.state===k).length,labels[k]])]);
   follow('machines');
   box(page,'sub',t('Previsões pelo tempo restante do jogo. Pausas, clima e automação podem mudar o horário.','Times use remaining game minutes. Pauses, weather and automation can change them.'));
   const line=box(page,'ag-controls');
   const search=field(line,t('Máquina, produto ou local','Machine, product or place'),'');
   const filter=select(line,t('Mostrar','Show'),[['all',t('Todas','All')],...Object.entries(labels)],'all');
   if(target)search.value=target.name;
   const results=box(page,'ops-machine-list');
   function update(){
    results.replaceChildren();
    const matches=list.filter(x=>(!target||search.value!==target.name||x.id===target.id)&&(filter.value==='all'||filter.value===x.state)&&norm([x.name,x.product,x.place].join(' ')).includes(norm(search.value)));
    if(!matches.length)box(results,'empty',t('Nenhuma máquina neste filtro.','No matching machines.'));
    let i=0;
    function next(){
     const end=Math.min(i+40,matches.length);
     for(;i<end;i++){
      const m=matches[i],when=eta(c,m);
      const finish=when?(when.day===c.today?'':date(when.day)+' • ')+Math.floor(when.time/100)+'h'+String(when.time%100).padStart(2,'0'):'';
      const detail=[m.place+' ('+m.x+', '+m.y+')',m.product?(m.qty>1?m.qty+' × ':'')+m.product:'',when?duration(m.minutes):''].filter(Boolean).join(' • ');
      const marker=row(results,m.name,detail,m.state==='ready'?t('Recolher','Collect')+(m.value?' • '+gold(m.value):''):m.state==='idle'?t('Livre','Idle'):finish||labels.busy,m.state==='ready'?'ops-good':'');
      if(m.region)btn(marker,t('Mapa','Map'),()=>openAdvisor(9,m.region+'|'+m.x+'|'+m.y));
     }
     if(i<matches.length){const more=btn(results,t('Ver mais','Show more'),()=>{more.remove();next()})}
    }
    next();
   }
   filter.onchange=search.oninput=update;update();
  }
  function economy(){
   const period=select(page,t('Ver movimentação de ouro','Review gold activity'),[['day',t('Hoje','Today')],['week',t('Últimos 7 dias','Last 7 days')],['season',t('Nesta estação','This season')]],'day');
   period.className='ops-period';
   const totals=box(page,'ops-totals');
   function refresh(){
    const r=finance(c,period.value);
    totals.replaceChildren();
    stats(totals,[[gold(c.money),t('Saldo','Balance')],[gold(r.income),t('Recebido','Received')],[gold(r.spent),t('Gasto','Spent')],[gold(r.net),t('Diferença','Net change')]]);
    const band=box(totals,'ag-status');
    el(band,'strong',t('Livre para gastar • ','Available to spend • ')+gold(r.book.cash));
    const held=r.book.entries.get('gold');
    el(band,'div',t('Reservado • ','Reserved • ')+gold(held.reserved)+(held.missing?t('   |   Faltam ','   |   Short by ')+gold(held.missing):''));
    const yesterday=o.accounts.find(x=>x.day===c.today-1);
    if(yesterday&&period.value==='day')el(band,'div',t('Ontem • entradas ','Yesterday • in ')+gold(yesterday.income)+t(' • saídas ',' • out ')+gold(yesterday.spent));
    box(totals,'sub',t('Dias registrados • ','Recorded days • ')+r.rows.length+t('. Mudanças simultâneas de saldo podem aparecer juntas.','. Simultaneous balance changes may be combined.'));
    const details=el(totals,'details');
    el(details,'summary',t('Histórico diário','Daily history'));
    for(const x of r.rows)row(details,date(x.day),'+'+gold(x.income)+'  /  −'+gold(x.spent),gold(x.balance-x.opening));
   }
   period.onchange=refresh;refresh();
   const r=finance(c);
   const assets=el(page,'details',null,'ops-assets');
   el(assets,'summary',t('Estimativas • remessas e produção','Estimates • shipping and production'));
   row(assets,t('Caixa de remessas','Shipping bin'),t('Ainda fora do saldo','Not yet in balance'),gold(r.bin));
   for(const x of o.bin)row(assets,x.name,'× '+x.qty,gold(x.value));
   row(assets,t('Máquinas prontas','Ready machines'),t('Produtos vendáveis','Shippable goods'),gold(r.ready));
   row(assets,t('Colheitas em 7 dias','Harvests within 7 days'),t('Um fruto comum por pé na próxima colheita, incluindo hoje','One normal item per plant at next harvest, including today'),gold(r.estimate));
   row(assets,t('Estoque livre','Free stock'),t('Itens vendáveis com preço conhecido, após reservas','Priced shippable items after reservations'),gold(r.stockValue));
   const comparison=box(page,'ops-compare');
   el(comparison,'h2',t('Vender ou processar?','Sell or process?'));
   const products=r.stock.filter(x=>x.options.length);
   if(products.length){
    const quality=q=>({0:t('Normal','Normal'),1:t('Prata','Silver'),2:t('Ouro','Gold'),4:t('Irídio','Iridium')})[q]||q;
    const controls=box(comparison,'ag-controls');
    const pick=select(controls,t('Produto','Product'),products.map((x,i)=>[i,x.name+' • '+quality(x.quality)]),0);
    const sort=select(controls,t('Priorizar','Prioritize'),[[0,t('Ganho por item','Gain per item')],[1,t('Ganho por dia','Gain per day')]],0);
    const output=box(comparison,'ops-quotes');
    function update(){
     output.replaceChildren();const item=products[+pick.value];
     row(output,t('Venda direta','Direct sale'),fmt(item.qty)+t(' livres',' free'),gold(item.price));
     for(const x of compare(item,+sort.value)){
      const gain=sort.value==='1'?x.daily:x.extra;
      row(output,x.product,x.machine+' • '+duration(x.minutes)+' • '+gold(x.price),(gain>0?'+':'')+gold(gain)+(sort.value==='1'?t('/dia','/day'):t('/item','/item')),gain>0?'ops-good':'ops-warn');
     }
    }
    pick.onchange=sort.onchange=update;update();
    box(comparison,'sub',t('Compare com a venda direta. O ganho por dia supõe 24 horas de uso e não desconta o custo da máquina.','Extra over direct sale per unit or 24 hours of continuous use. Excludes equipment costs, downtime and availability.'));
   }else box(comparison,'sub',t('Guarde frutas, legumes, leite ou ovos compatíveis para comparar.','Store supported fruit, vegetables, milk or eggs to compare.'));
   const stock=el(page,'details');
   el(stock,'summary',t('Maiores valores livres no estoque','Most valuable free stock'));
   for(const x of r.stock.filter(x=>x.qty>0).slice(0,12))row(stock,x.name,x.qty+' × '+gold(x.price),gold(x.total));
  }
  show(section);
 }
 window.farmOps={render,actions,finance,compare,eta,herd};
})();
