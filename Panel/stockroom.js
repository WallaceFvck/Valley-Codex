(()=>{
 const {t,norm}=planner;
 const fmt=n=>Number(n).toLocaleString(document.documentElement.lang);
 const grades=[0,1,2,4];
 const grade=q=>({0:t('Normal','Normal'),1:t('Prata','Silver'),2:t('Ouro','Gold'),4:t('Irídio','Iridium')})[q]||String(q);
 const sum=rows=>rows.reduce((n,x)=>n+x[0],0);
 const building=x=>x.kind==='construction'||x.kind==='building';
 const materials=b=>[...(b.cost?[{key:'gold',qty:b.cost}]:[]),...(b.materials||[])];
 function ledger(c){
  const f=c.goals,stock=f?.stock||{},entries=new Map(),needs=[],hints=new Map();
  const names=new Map(c.items||[]);
  names.set('gold',t('Ouro (g)','Gold (g)'));
  const name=key=>names.get(key)||f?.stockNames?.[key]||key;
  function entry(key){
   if(!entries.has(key)){
    const stacks=key==='gold'?[[c.money,0,0]]:(stock[key]||[]);
    entries.set(key,{key,name:name(key),total:sum(stacks),stacks,free:stacks.map(x=>[...x]).sort((a,b)=>a[1]-b[1]||b[2]-a[2]),claims:[]});
   }
   return entries.get(key);
  }
  for(const key of Object.keys(stock))entry(key);
  entry('gold');
  const hint=(key,label)=>{
   if(!hints.has(key))hints.set(key,new Set());
   hints.get(key).add(label);
  };
  const pending=c.state.tasks.filter(x=>!x.done);
  function request(key,qty,quality,source,alternatives){
   if(!key||!Number.isInteger(qty)||qty<1)return;
   needs.push({key,qty,quality:quality||0,source,alternatives});
  }
  for(const h of c.state.holds||[])request(h.key,h.qty,h.quality,h);
  const plans=(f?.blueprints||[]).filter(b=>b.builder!=='None');
  const slots=new Map();
  if(f?.canRead&&!f.joja&&!f.centerDone)for(const b of c.bundles||[]){
   for(const x of b.choices||[]){
    const id=b.key+'/'+x.index+'/'+b.goal;
    slots.set(id,x);
    if(!pending.some(y=>y.kind==='slot'&&y.key===id)){
     if(x.id==='gold'&&pending.some(y=>y.kind==='bundle'&&y.key===b.key))
      request('gold',x.count,0,{title:b.name});
     else hint(x.id,b.name+' × '+x.count+(x.quality?' • '+grade(x.quality)+'+':''));
    }
   }
  }
  for(const x of f?.museum?.missing||[])if(!pending.some(y=>y.kind==='museum'&&y.key===x.key))hint(x.key,t('Museu • ainda não doado','Museum • not donated yet'));
  for(const task of pending){
   const k=task.key||'';
   if(building(task)){
    const b=plans.find(x=>x.key===k);
    if(b&&b.built+b.started<(task.goal||1))for(const m of materials(b))request(m.key,m.qty,0,task);
   }else if(task.kind==='item')request(k,task.goal,0,task);
   else if(task.kind==='museum')request(k,1,0,task);
   else if(task.kind==='slot'){
    const x=slots.get(k);
    if(x)request(x.id,x.count,x.quality,task);
   }else if(task.kind==='perfect'||task.kind==='craft'||task.kind==='cook'){
    if(k.startsWith('ship|'))request('(O)'+k.slice(5).replace(/^\(O\)/,''),1,0,task);
    const recipe=task.kind==='perfect'?k:task.kind+'|'+k;
    const batches=task.kind==='perfect'?1:Math.max(1,task.goal-(task.value||0));
    for(const part of f?.planning?.recipes?.[recipe]||[])
     request(part.items[0]||part.key,part.count*batches,0,task,part.items.length?part.items:undefined);
   }
  }
  // Allocate scarce qualities first, then exact ingredients before interchangeable ones.
  needs.sort((a,b)=>b.quality-a.quality||(a.alternatives?.length||1)-(b.alternatives?.length||1));
  for(const n of needs){
   let left=n.qty;
   for(const key of n.alternatives||[n.key]){
    const e=entry(key),before=left;
    for(const stack of e.free){
     if(stack[1]<n.quality)continue;
     const take=Math.min(left,stack[0]);left-=take;stack[0]-=take;
     if(!left)break;
    }
    if(before>left)e.claims.push({source:n.source,amount:before-left,quality:n.quality,missing:0});
    if(!left)break;
   }
   if(left)entry(n.key).claims.push({source:n.source,amount:0,quality:n.quality,missing:left});
  }
  const remaining=Object.create(null);
  for(const e of entries.values()){
   e.free=e.free.filter(x=>x[0]>0);
   e.available=sum(e.free);e.reserved=e.total-e.available;
   e.missing=e.claims.reduce((n,x)=>n+x.missing,0);
   if(e.free.length&&e.key!=='gold')remaining[e.key]=e.free;
  }
  function plan(b){
   const task=pending.find(x=>building(x)&&x.key===b.key);
   const paid=task&&b.built+b.started>=task.goal;
   const parts=materials(b).map(m=>{
    const e=entries.get(m.key),held=e?.claims.filter(x=>x.source===task).reduce((n,x)=>n+x.amount,0)||0;
    const have=task?held:e?.available||0;
    return {...m,name:name(m.key),have,missing:Math.max(0,m.qty-have)};
   });
   const base=b.baseKey&&!f.structures?.includes(b.baseKey)?plans.find(x=>x.key===b.baseKey)?.name||b.baseKey:null;
   return {task,paid,base,parts,ready:!base&&parts.every(x=>!x.missing)};
  }
  return {entries,hints,plans,name,plan,remaining,cash:entries.get('gold').available};
 }
 function available(c,existing){
  if(!c.goals?.stock||c.netStock)return c;
  const book=existing||ledger(c);
  return {...c,netStock:true,money:book.cash,goals:{...c.goals,stock:book.remaining}};
 }
 function render(host,c,{el,box,btn,select,field,back,save,review,journal,target}){
  const state=c.state,f=c.goals;
  const top=box(host,'top');
  btn(top,'‹ '+t('Início','Home'),back,'stock-back');
  el(top,'h2',t('Estoque e projetos','Stock and projects'));
  if(!f?.stock){box(host,'warning',t('Estoque indisponível. Reabra o Codex.','Stock unavailable. Reopen the Codex.'));return}
  state.holds??=[];
  let book=ledger(c),mode=target==='build'||target?.building?'build':'items',selected=book.entries.has(target)?target:null;
  let query='',filter='all',chosen=target?.building||'',feedback='';
  const change=codexNavigation.header(host,el,top,projects.calendar(c.today));
  const tabs=box(host,'ag-tabs stock-tabs'),main=box(host,'ag-panel stock-panel');
  const buttons=new Map();
  for(const [id,label] of [['items',t('Estoque','Stock')],['held',t('Reservas','Reservations')],['build',t('Construções','Buildings')]])
   buttons.set(id,btn(tabs,label,()=>{mode=id;selected=null;query='';filter='all';draw()},'stock-'+id));
  const banner=()=>box(main,'sub',t('Abra um item para ver onde está e quanto pode vender sem usar as reservas.','Backpack and storage at last refresh. Reservations are advisory.'));
  function draw(){
   main.dataset.item=selected||'';
   change(mode,buttons.get(mode).textContent);
   for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(mode===id));
   main.replaceChildren();
   if(feedback){box(main,'callout',feedback);feedback=''}
   if(mode==='build')buildings();
   else if(selected)details();
   else inventory();
  }
  function commit(holds,msg){
   const previous=state.holds;
   state.holds=holds;
   if(!save()){state.holds=previous;box(main,'warning',t('Sem espaço no Diário.','Diary is full.'));return}
   book=ledger(c);feedback=msg;draw();
  }
  function inventory(){
   const list=[...book.entries.values()].filter(e=>e.total||e.claims.length)
    .sort((a,b)=>Number(b.key==='gold')-Number(a.key==='gold')||a.name.localeCompare(b.name));
   const reserved=list.filter(e=>e.claims.length);
   const stats=box(main,'ag-stats');
   for(const [n,label] of [[list.filter(e=>e.total&&e.key!=='gold').length,t('Itens','Items')],[reserved.length,t('Com reserva','Reserved')],[reserved.filter(e=>e.missing).length,t('Com falta','Short')],[fmt(book.cash)+'g',t('Saldo livre','Free gold')]]){
    const stat=box(stats,'ag-stat');el(stat,'strong',n);el(stat,'span',label);
   }
   if(mode==='held')box(main,'sub',t('Abra um item para conferir a reserva ou liberar o que você separou.','Tracked tasks hold resources until completed or deleted. Open an item to remove a manual reservation.'));
   else banner();
   const controls=box(main,'ag-controls');
   const search=field(controls,t('Buscar item ou local','Find item or place'),query);
   search.className='stock-search';
   const view=select(controls,t('Mostrar','Show'),[['all',t('Todos','All')],['free',t('Com sobra','Surplus')],['missing',t('Com falta','Short')],['bag',t('Na mochila','In backpack')]],filter);
   const results=box(main,'stock-list');
   function update(){
    results.replaceChildren();query=search.value;filter=view.value;
    const matches=list.filter(e=>(mode!=='held'||e.claims.length)&&({all:true,free:e.available>0,missing:e.missing>0,bag:e.stacks.some(s=>s[2]===0)})[filter]&&
     norm([e.name,e.key,...e.stacks.map(x=>f.sources?.[x[2]])].join(' ')).includes(norm(query)));
    if(!matches.length)box(results,'empty',t('Nenhum item neste filtro.','No matching items.'));
    let index=0;
    function page(){
     const last=Math.min(index+40,matches.length);
     for(;index<last;index++){
      const e=matches[index];
      const line=btn(results,'',()=>{selected=e.key;draw();scrollTo(0,0)},'stock-line');
      const label=box(line,'');el(label,'strong',e.name);
      el(label,'div',e.missing?t('Faltam ','Short ')+fmt(e.missing):e.reserved?t('Reservado • ','Reserved • ')+fmt(e.reserved):e.key==='gold'?t('Saldo','Balance'):t('Posso vender isso?','Can I sell this?'));
      el(line,'span',fmt(e.available)+t(e.available===1?' livre de ':' livres de ',' free of ')+fmt(e.total)+' ›');
     }
     if(index<matches.length){const more=btn(results,t('Ver mais','Show more'),()=>{more.remove();page()},'stock-more')}
    }
    page();
   }
   search.oninput=view.onchange=update;update();
  }
  function details(){
   const e=book.entries.get(selected);
   btn(main,'‹ '+t('Lista','List'),()=>{selected=null;draw()},'stock-list-back');
   if(!e){box(main,'warning',t('Item fora do estoque lido. Confira a mochila e os baús.','Item not found in scanned stock. Check backpack and chests.'));return}
   const gold=e.key==='gold';
   el(main,'h2',e.name);
   if(window.openAdvisor&&!gold){
    btn(main,t('Mostrar no mapa','Show on map'),()=>openAdvisor(9,e.key));
    btn(main,t('Ver receitas','View recipes'),()=>openAdvisor(5,'',e.key));
   }
   const blocked=f.noShipping?.includes(e.key);
   const summary=box(main,'ag-status stock-answer'+(!e.available||blocked||book.hints.has(e.key)?' blocked':''));
   el(summary,'strong',gold?t('Saldo disponível','Free balance'):t('Posso vender isso?','Can I sell this?'));
   el(summary,'div',fmt(e.available)+t(e.available===1?' livre de ':' livres de ',' free of ')+fmt(e.total)+' • '+fmt(e.reserved)+t(e.reserved===1?' reservado':' reservados',' reserved'));
   if(!gold)el(summary,'div',blocked?t('Este item não vai na caixa de remessas.','This item cannot go in the shipping bin.'):
    !e.available?t('Guarde tudo para suas metas.','Keep all units for your goals.'):
    book.hints.has(e.key)?t('Confira os usos pendentes antes de vender.','Review pending uses before selling.'):
    t('Pode vender até ','You can sell up to ')+fmt(e.available)+t(' sem afetar as reservas. Confira a qualidade abaixo.',' without affecting reservations. Check quality below.'));

   if(book.hints.has(e.key))box(main,'warning',t('Uso pendente sem reserva • ','Unreserved use • ')+[...book.hints.get(e.key)].join(' • '));
   if(!gold){
    for(const q of grades){
     const stacks=e.stacks.filter(s=>s[1]===q);
     if(!stacks.length)continue;
     const row=box(main,'stock-grade');
     const unit=f.prices?.find(x=>x.key===e.key&&x.quality===q);
     const available=sum(e.free.filter(s=>s[1]===q));
     el(row,'strong',grade(q)+' • '+available+t(available===1?' livre de ':' livres de ',' free of ')+sum(stacks));
     if(unit)el(row,'div',fmt(unit.price)+t('g por unidade • valor livre ','g each • free value ')+fmt(available*unit.price)+'g');
     const places=new Map();
     for(const [n,,loc] of stacks)places.set(loc,(places.get(loc)||0)+n);
     el(row,'div',[...places].map(([loc,n])=>(!loc?t('Mochila','Backpack'):f.sources?.[loc]||t('Baú','Chest'))+' × '+fmt(n)).join(' • '));
    }
    box(main,'sub',t('Itens da mesma qualidade podem incluir variantes. Antes de vender, confira também missões e presentes que você não anotou.','Grouped by ID and quality. Variants can share IDs. Check quests, gifts and untracked uses before selling.'));
   }
   for(const source of new Set(e.claims.map(x=>x.source))){
    const claims=e.claims.filter(x=>x.source===source);
    const n=claims.reduce((s,x)=>s+x.amount,0),missing=claims.reduce((s,x)=>s+x.missing,0);
    const line=box(main,'stock-claim');
    const text=box(line,'');el(text,'strong',source.reason||source.title);
    el(text,'div',t('Reservado • ','Reserved • ')+fmt(n)+(claims[0].quality?' • '+grade(claims[0].quality)+'+':'')+(missing?t(' • faltam ',' • short ')+fmt(missing):''));
    if(state.holds.includes(source))btn(line,t('Liberar','Release'),()=>commit(state.holds.filter(h=>h!==source),t('Reserva liberada.','Reservation released.')),'stock-release');
    else btn(line,t('Diário','Diary'),journal,'stock-journal');
   }
   const form=el(main,'form',null,'stock-form');
   const qty=field(form,t('Quantidade','Quantity'),1);qty.type='number';qty.min=1;qty.max=999999999;qty.required=true;
   const quality=gold?null:select(form,t('Qualidade mínima','Min. quality'),grades.map(q=>[q,q?grade(q):t('Qualquer','Any')]),0);
   const reason=field(form,t('Guardar para quê?','Save for what?'),'',80);reason.placeholder=t('Reserva pessoal','Personal reserve');
   const submit=btn(form,t('Reservar','Reserve'),null,'primary stock-reserve');submit.type='submit';
   form.onsubmit=event=>{
    event.preventDefault();
    if(state.holds.length>=200){box(main,'warning',t('Limite de 200 reservas manuais.','Limit of 200 manual reservations.'));return}
    commit([...state.holds,{key:e.key,qty:+qty.value,quality:+(quality?.value||0),reason:reason.value.trim()||reason.placeholder}],t('Reserva salva.','Reservation saved.'));
   };
  }
  function buildings(){
   const plans=book.plans.slice().sort((a,b)=>Number(!!book.plan(b).task)-Number(!!book.plan(a).task)||a.name.localeCompare(b.name));
   if(!plans.length){box(main,'empty',t('Sem projetos disponíveis.','No plans available.'));return}
   chosen=plans.some(b=>b.key===chosen)?chosen:plans.find(b=>book.plan(b).task)?.key||plans.find(b=>b.key==='Coop')?.key||plans[0].key;
   const pick=select(main,t('Construção ou melhoria','Building or upgrade'),plans.map(b=>[b.key,(book.plan(b).task?'★ ':'')+b.name]),chosen);
   pick.className='stock-blueprint';
   pick.onchange=()=>{chosen=pick.value;draw()};
   const b=plans.find(p=>p.key===chosen),p=book.plan(b);
   const head=box(main,'ag-status'+(!p.ready&&!p.paid?' blocked':''));
   el(head,'strong',p.paid?t('Obra iniciada • recursos liberados','Construction started • resources released'):p.ready?t('Recursos suficientes','Enough resources'):t('Ainda faltam recursos','Still needed'));
   el(head,'div',[b.builder==='Wizard'?t('Mago','Wizard'):b.builder,b.days+t(b.days===1?' dia':' dias',b.days===1?' day':' days'),t('Concluídas • ','Built • ')+b.built].join(' • '));
   if(p.base&&!p.paid)box(main,'warning',t('Construa primeiro · ','Build first · ')+p.base);
   if(!p.paid)for(const m of p.parts){
    const line=box(main,'stock-grade');
    el(line,'strong',m.name+' • '+fmt(Math.min(m.have,m.qty))+' / '+fmt(m.qty));
    const meter=box(line,'meter');el(meter,'i').style.width=Math.min(100,100*m.have/m.qty)+'%';
    el(line,'div',m.missing?t('Faltam ','Short ')+fmt(m.missing):t('Completo','Complete'));
    if(m.key!=='gold'){
     const e=book.entries.get(m.key);
     if(e)el(line,'div',e.stacks.map(([n,,s])=>(s?f.sources[s]:t('Mochila','Backpack'))+' × '+n).join(' · '));
    }else if(m.missing&&c.operations){
     const fin=farmOps.finance(c,'week'),avg=fin.net/Math.max(1,fin.rows.length);
     el(line,'div',t('Valor dos itens livres · ','Free stock value · ')+fmt(fin.stockValue)+'g'+(avg>0?t(' · dias para juntar o ouro na média da semana · ',' · days at weekly average ')+Math.ceil(m.missing/avg):''));
    }
   }
   box(main,'sub',t('Custos básicos do jogo. Confira desbloqueios, terreno e preço final com o construtor. Materiais nos baús precisam ser retirados.','Base game costs. Check unlocks, site and final price with the builder. Collect stored materials first.'));
   if(p.task)btn(main,t('Ver tarefa no Diário','View diary task'),journal,'stock-journal');
   else if(b.started)box(main,'callout',t('Obra em andamento.','Already under construction.'));
   else btn(main,t('Revisar tarefa e reservar','Review task and reserve'),()=>review({title:t('Construir ','Build ')+b.name+(b.built?' #'+(b.built+1):''),kind:'construction',goal:b.built+1,key:b.key,value:b.built,day:c.today,
    project:t('Construções','Buildings'),hint:t('Materiais e ouro reservados. Veja o estoque para conferir faltas.','Materials and gold reserved. Check stock for shortages.')}),'primary stock-plan');
  }
  draw();
 }
 window.stockroom={ledger,available,render};
})();
