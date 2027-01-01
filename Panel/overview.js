(()=>{
 const {t,norm,fishInfo}=planner;
 const clock=n=>Math.floor(n/100)+'h'+String(n%100).padStart(2,'0');
 const fmt=n=>Number(n).toLocaleString(document.documentElement.lang);
 const date=d=>projects.calendar(d);
 const minutes=n=>Math.floor(n/100)*60+n%100;
 function build(c,data=window.perfection?.data){
  const alerts=[],offers=[],future=[],keep=[];
  const f=c.goals,day=c.today;
  const pending=c.state.tasks.filter(x=>!x.done);
  const add=(group,title,detail,action,rank=0)=>{
   if(action&&typeof action==='object'){
    const old=pending.find(x=>norm(x.title)===norm(action.title)||(action.kind&&x.kind===action.kind&&x.key===action.key)||
     (action.kind==='slot'&&x.kind==='bundle'&&String(x.key)===String(action.bundle)));
    if(old){
     detail+=t(' • No Diário',' • In diary');
     action=old.day>day?'agenda':'journal';
    }
   }
   group.push({title,detail,action,rank});
  };
  const manual=(title,when=day,deadline)=>({title,day:when,deadline,kind:'',key:'',goal:1});
  for(const q of c.quests){
   if(q.days===1)add(alerts,q.title,t('Missão • vence hoje','Quest • due today'),manual(q.title,day,day));
   if(q.days>1&&q.days<=7){
    const due=day+q.days-1;
    add(future,q.title,t('Prazo da missão • ','Quest due • ')+date(due),manual(q.title,due,due),due);
   }
  }
  const birthday=c.people.find(x=>x.id===c.birthday);
  if(birthday&&!birthday.gift&&c.time<2200){
   const title=t('Presentear ','Give a gift to ')+birthday.name;
   add(alerts,title,t('Aniversário hoje','Birthday today'),{...manual(title,day,day),kind:'gift',key:birthday.id},3);
  }
  if(c.festival||c.passive)add(alerts,t('Festival hoje','Festival today'),t('Confira os horários no calendário','Check the calendar for hours'),null,3);
  if(c.day>=26)add(alerts,t('Fim da estação','Season ending'),c.day===28?t('Último dia • confira os cultivos','Last day • check your crops'):
    t('Dias restantes após hoje • ','Days left after today • ')+(28-c.day),null,4);
  if(c.dry&&!c.rain)add(alerts,t('Regar cultivos secos','Water dry crops')+' ('+c.dry+')',t('Na fazenda','On the farm'),manual(t('Regar cultivos secos','Water dry crops')+' ('+c.dry+')'),5);
  if(c.goals?.plots)agriculture.notices(c,add,alerts,future);
  const late=pending.filter(x=>x.day<day).length;
  if(late)add(alerts,late+t(late===1?' tarefa atrasada':' tarefas atrasadas',late===1?' overdue task':' overdue tasks'),t('Conclua ou escolha outra data.','Finish or pick another date.'),'journal',6);
  const next=pending.filter(x=>x.day>day&&x.day<=day+6).sort((a,b)=>a.day-b.day);
  for(const when of new Set(next.map(x=>x.day))){
   const tasks=next.filter(x=>x.day===when);
   add(future,tasks[0].title+(tasks.length>1?' +'+(tasks.length-1):''),date(when),'agenda',when);
  }
  // Include already scheduled goals when computing deadlines. Opening a card checks the diary again.
  const book=window.stockroom&&f?.stock?stockroom.ledger(c):null;
  const net=window.stockroom?.available(c,book)||c;
  const snapshot={...net,state:{...net.state,tasks:[]}};
  if(book){
   const short=[...book.entries.values()].filter(e=>e.missing);
   if(short.length)add(alerts,t('Reservas incompletas • ','Unfilled reservations • ')+short.length,short.slice(0,3).map(x=>x.name+' × '+x.missing).join(' • '),'stock',5);
   for(const b of book.plans){
    const p=book.plan(b);
    if(p.task&&p.ready&&!p.paid)add(offers,b.name,t('Recursos da obra reunidos','Building resources collected'),'build',3);
   }
  }
  const center=f?.canRead&&!f.joja&&!f.centerDone&&f.planting&&f.stock&&f.crops&&f.forage&&f.structures
   ?projects.build(snapshot,'center').rows.filter(x=>x.kind==='slot'&&!x.optional):[];
  const ready=center.filter(x=>x.rank===0&&x.day===day&&x.itemId!=='gold');
  const vault=center.filter(x=>x.rank===0&&x.itemId==='gold');
  const money=vault.reduce((n,x)=>n+x.amount,0);
  if(money>0){
   const balance=net.money-money;
   add(offers,t('Cofre • ','Vault • ')+fmt(money)+'g',t('Saldo após contribuir • ','Balance after payment • ')+fmt(balance)+'g','center',6);
   if(balance<net.money*.25)add(alerts,t('Confira o orçamento','Review your budget'),t('Separe o dinheiro das sementes antes do Cofre','Budget for seeds before paying the Vault'),'center',4);
  }
  if(ready.length)add(offers,t('Centro • ','Center • ')+ready.length+t(ready.length===1?' entrega pronta':' entregas prontas',ready.length===1?' item ready':' items ready'),
   (ready.find(x=>x.last)||ready[0]).title,'center',1);
  const seen=new Set();
  for(const x of center){
   if(x.itemId==='gold')continue;
   if(x.deadline!=null&&x.deadline>=day&&!seen.has(x.itemId)){
    seen.add(x.itemId);
    const now=x.deadline===day;
    add(now?alerts:future,t('Plantar ','Plant ')+x.wiki,
     (now?t('Último dia','Last day'):date(x.deadline))+t(' • sem aceleradores',' • without speed boosts'),
     {...manual(t('Plantar ','Plant ')+x.wiki,day,x.deadline),hint:x.hint},now?1:x.deadline);
   }
   if(x.rank===0.5&&x.day===day&&!c.windows?.[x.wiki]&&x.deadline==null&&f.forage.some(y=>y.key===x.itemId&&y.season===Math.floor(day/28)%4))
    add(offers,x.title,x.hint,x,2);
   if(x.rank===0||f.crops?.[x.itemId]||x.deadline!=null)
    add(keep,x.title,x.hint,x,x.rank);
  }
  const donations=f?.museum?.missing?.filter(x=>net.goals.stock?.[x.key]?.some(([n])=>n>0))||[];
  if(donations.length){
   const later=c.time>=1800||c.festival;
   add(later?future:offers,t('Museu • ','Museum • ')+donations.length+t(donations.length===1?' peça para doar':' peças para doar',donations.length===1?' item to donate':' items to donate'),
    (later?t('Confira a abertura amanhã • ','Check opening tomorrow • '):'')+donations.slice(0,2).map(x=>x.name).join(', ')+(donations.length>2?'…':''),
    'museum',later?day+1:3);
  }
  const targets=new Map();
  for(const x of center)if(c.windows?.[x.wiki]&&x.rank!==0&&!f.stock[x.itemId]?.some(([n])=>n>0))targets.set(x.wiki,x);
  for(const r of data?.goals?.find(g=>g.id==='fish')?.entries||[]){
   if(r.current<r.total&&!targets.has(r.name))targets.set(r.name,null);
  }
  const catches=[],rain=[];
  if(c.hasRod)for(const [name,slot] of targets){
   const w=fishInfo(c,name);
   if((w.now||w.later)&&c.windows[name]?.id)catches.push({name,slot,w,soon:w.now&&minutes(w.end)-minutes(c.time)<=90});
   else if(!c.rain&&c.windows?.[name]?.weather==='rainy'&&fishInfo({...c,rain:true,time:600},name).rank<1)rain.push(name);
  }
  catches.sort((a,b)=>Number(b.soon)-Number(a.soon)||a.w.rank-b.w.rank||Number(!!b.slot)-Number(!!a.slot)||a.w.end-b.w.end);
  for(const {name,slot,w,soon} of catches.slice(0,2)){
   const title=t('Pescar ','Catch ')+name;
   const detail=(soon?t('Até ','Until ')+clock(w.end)+' • ':'')+(slot?t('Centro • ','Center • '):'')+w.hint;
   add(soon?alerts:offers,title,detail,{...manual(title,day,day),kind:'species',key:c.windows[name].id,hint:w.hint},soon?2:w.now?0:5);
  }
  if(rain.length)add(future,t('Quando chover','When it rains'),rain.slice(0,3).join(' • ')+t(' • confira horário e estação',' • check time and season'),null,Infinity);
  for(const [n,label] of [[c.ripe,t('Colher cultivos maduros','Harvest ripe crops')],[c.operations?0:c.machines,t('Recolher produtos das máquinas','Collect machine output')]]){
   if(n)add(offers,label+' ('+n+')',t('Na fazenda','On the farm'),manual(label+' ('+n+')'),7);
  }
  if(c.operations){
   for(const x of farmOps.actions(c))add(x.alert?alerts:offers,x.title,x.detail,x.section,x.priority);
   const bin=c.operations.bin.reduce((n,x)=>n+x.value,0);
   if(bin)add(offers,t('Caixa de remessas','Shipping bin'),t('Estimativa • ','Estimate • ')+fmt(bin)+'g','economy',8);
  }
  for(const list of [alerts,offers,future,keep])list.sort((a,b)=>a.rank-b.rank);
  return {alerts,offers,future,keep};
 }
 function render(host,c,{el,btn,box,open,weather,luck}){
  const groups=build(c);
  if(window.advisor&&Object.keys(c.state.preferences||{}).some(k=>/^(w\d|limit|skip)/.test(k))){
   const chosen=advisor.prioritize(c,groups);
   for(const key of Object.keys(groups))groups[key]=chosen.filter(x=>x.section===key);
  }
  const head=box(host,'farm-head');
  const identity=box(head,'farm-name');
  el(identity,'span',c.farmName||t('Minha fazenda','My farm'));
  el(identity,'div',date(c.today)+'  •  '+clock(c.time));
  const balance=box(head,'farm-balance',fmt(c.money)+'g');
  balance.title=t('Saldo atual','Current balance');
  const strip=box(host,'farm-strip');
  for(const label of [weather,luck,c.ripe?t('Para colher · ','Ready to harvest · ')+c.ripe:t('Nada para colher','Nothing to harvest'),c.machines+t(c.machines===1?' máquina pronta':' máquinas prontas',c.machines===1?' machine ready':' machines ready')])el(strip,'span',label);
  const row=(p,x)=>{
   const b=x.action?btn(p,'',()=>open(x.action),'farm-item'):box(p,'farm-item');
   el(b,'span',x.title);el(b,'div',x.detail);
   if(x.action)el(b,'small',actionLabel(x.action),'destination');
  };
  const more=(p,label,list)=>{
   const d=el(p,'details',null,'farm-fold');
   el(d,'summary',label+' ('+list.length+')');
   for(const x of list)row(d,x);
   return d;
  };
  const columns=box(host,'farm-columns');
  for(const [key,title,empty] of [
   ['alerts',t('Confira primeiro','Check first'),t('Sem alertas no momento.','No alerts right now.')],
   ['offers',t('Se der tempo','If you have time'),t('Sem novas oportunidades detectadas.','No new opportunities detected.')]]){
   const col=box(columns,'farm-col '+key);
   el(col,'h3',title);
   const list=groups[key];
   if(!list.length)box(col,'farm-quiet',empty);
   const visible=key==='alerts'?2:1;
   for(const item of list.slice(0,visible))row(col,item);
   if(list.length>visible)more(col,t('Ver mais','Show more'),list.slice(visible));
  }
  const lower=box(host,'farm-lower');
  if(groups.future.length)more(lower,t('Próximos passos','Coming up'),groups.future);
  if(groups.keep.length){
   const fold=more(lower,t('O que guardar','What to keep'),groups.keep);
   const tip=box(fold,'farm-quiet',t('Sugestões para os conjuntos. Nenhum item é bloqueado.','Bundle suggestions. No items are locked.'));
   fold.firstChild.after(tip);
  }
  if(!c.goals)box(host,'farm-quiet',t('Dados parciais • clique em Atualizar.','Partial data • select Refresh.'));
  const foot=box(host,'farm-foot');
  btn(foot,t('Planejar meu dia','Plan my day'),()=>open('today'),'farm-day');
  btn(foot,t('Estoque','Stock'),()=>open('stock'),'quick-stock');
  btn(foot,t('Mapa','Map'),()=>open('map'),'quick-map');
  btn(foot,t('Resumo do dia','Daily report'),()=>open('report'),'quick-report');
 }
 const destinations={
  animals:t('Ver animais','View animals'),machines:t('Ver máquinas','View machines'),economy:t('Ver economia','View finances'),
  center:t('Ver conjuntos','View bundles'),museum:t('Ver doações','View donations'),journal:t('Abrir Diário','Open diary'),
  agenda:t('Ver agenda','View schedule'),agriculture:t('Ver lavoura','View crops'),stock:t('Ver estoque','View stock'),build:t('Ver construções','View buildings')
 };
 function actionLabel(action){
  if(typeof action==='string')return destinations[action]||t('Ver detalhes','View details');
  return action.calculator?t('Simular plantio','Plan planting'):t('Revisar tarefa','Review task');
 }
 window.overview={build,render,actionLabel};
})();
