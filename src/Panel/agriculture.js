(()=>{
 const {t,norm}=planner;
 const date=projects.calendar;
 const fmt=n=>Number(n).toLocaleString(document.documentElement.lang);
 const dayLabel=(c,d)=>d===c.today?t('Hoje','Today'):d===c.today+1?t('Amanhã','Tomorrow'):date(d);
 const season=d=>Math.floor(d/28)%4;
 const mask=seasons=>seasons.reduce((n,i)=>n|(1<<i),0);
 // Match the game's float arithmetic and maximum of three phase-shortening passes.
 function growth(crop,speed=0,profession=false,water=false){
  const phases=[...crop.phases],f=Math.fround;
  let rate=f(speed);
  if(crop.paddy&&water)rate=f(rate+0.25);
  if(profession)rate=f(rate+f(0.1));
  let remove=Math.ceil(f(crop.days*rate));
  for(let pass=0;pass<3&&remove>0;pass++){
   for(let i=0;i<phases.length&&remove>0;i++){
    if(phases[i]>(i===0?1:0)&&phases[i]!==99999){phases[i]--;remove--}
   }
  }
  return phases.reduce((sum,n)=>sum+n,0);
 }
 function windowFor(start,seasons,sheltered){
  if(sheltered||seasons===15)return {end:start+27,continuous:true};
  if(!(seasons&(1<<season(start))))return {end:start-1,continuous:false};
  let end=start-start%28-1;
  for(let i=0;i<4&&(seasons&(1<<((season(start)+i)%4)));i++)end+=28;
  return {end,continuous:false};
 }
 function forecast(start,left,regrow,seasons,sheltered){
  const {end,continuous}=windowFor(start,seasons,sheltered);
  const first=start+left;
  const valid=start<=end,loss=!continuous&&left>0&&first>end;
  const cycles=loss||!valid||first>end?0:1+(regrow>0?Math.floor((end-first)/regrow):0);
  const last=cycles?first+(cycles-1)*Math.max(0,regrow):null;
  return {end,continuous,valid,loss,first,cycles,last,slack:continuous?Infinity:end-first};
 }
 function calculate(c,crop,opt){
  const days=growth(crop,opt.speed,opt.profession,opt.water);
  const seasons=mask(crop.seasons);
  const start=c.today+opt.offset;
  const out=forecast(start,days,crop.regrow,seasons,opt.sheltered);
  const stock=(c.goals.stock?.[crop.seed]||[]).reduce((sum,[n])=>sum+n,0);
  const buy=Math.max(0,opt.quantity-stock);
  const cost=buy===0?0:opt.price==null?null:buy*opt.price;
  let next=null;
  if(out.loss){
   for(let i=1;i<=112;i++){
    const w=windowFor(start+i,seasons,false);
    if(w.continuous||w.end>=start+i+days){next=start+i;break}
   }
  }
  return {...out,start,days,stock,buy,cost,next,deadline:out.continuous||!out.valid?null:out.end-days};
 }
 function read(c){
  return (c.goals?.plots||[]).map(({plot:p,count})=>{
   const w=forecast(c.today,p.left,p.regrow,p.seasons,p.sheltered);
   const risk=w.loss?'lost':p.left===0?'ready':p.dry&&w.slack===0?'urgent':p.dry?'dry':w.slack===0?'tight':'growing';
   return {...p,...w,count,risk};
  }).sort((a,b)=>Number(b.risk==='urgent')-Number(a.risk==='urgent')||Number(b.loss)-Number(a.loss)||a.left-b.left||a.name.localeCompare(b.name));
 }
 const harvestCount=n=>n+t(n===1?' colheita':' colheitas',n===1?' harvest':' harvests');
 const count=rows=>rows.reduce((n,x)=>n+x.count,0);
 function summary(c){
  const rows=read(c),urgent=rows.filter(x=>x.risk==='urgent'),lost=rows.filter(x=>x.loss);
  const upcoming=rows.filter(x=>!x.loss&&x.left>0).sort((a,b)=>a.left-b.left);
  const next=upcoming.filter(x=>x.left===upcoming[0]?.left);
  return {rows,urgent,lost,next};
 }
 function notices(c,add,alerts,future){
  const {urgent,lost,next,rows}=summary(c);
  const names=list=>[...new Set(list.map(x=>x.name))].slice(0,3).join(', ');
  if(urgent.length)add(alerts,t('Regar hoje para não perder • ','Water today to save • ')+count(urgent),names(urgent),'agriculture',1);
  if(lost.length)add(alerts,t('Fora do prazo • ','Too late to mature • ')+count(lost),names(lost)+t(' • previsão até o fim do ciclo',' • estimated before season change'),'agriculture',2);
  const seeds=[];
  for(const p of c.goals.planting||[]){
   if(!p.phases?.length||!p.name||!c.goals.stock?.[p.seed]?.some(([n])=>n>0))continue;
   const r=calculate(c,p,{offset:0,quantity:1,profession:c.goals.agriculturist});
   if(r.deadline===c.today)seeds.push(p);
  }
  if(seeds.length)add(alerts,t('Último plantio ao ar livre','Last outdoor planting day'),
   names(seeds)+t(' • sem acelerador e sem bônus de água',' • no fertilizer or paddy boost'),{calculator:seeds[0].seed,title:t('Simular plantio','Simulate planting')},3);
  const ending=rows.filter(x=>!x.left&&!x.continuous&&x.end===c.today);
  if(ending.length)add(alerts,t('Último dia para colher • ','Harvest today • ')+count(ending),names(ending),'agriculture',1);
  if(next.length)add(future,t('Próxima colheita • ','Next harvest • ')+count(next),dayLabel(c,next[0].first)+' • '+names(next),'agriculture',next[0].first);
 }
 function render(host,c,{el,box,btn,select,field,check,review,back,initialSeed}){
  c=window.stockroom?.available(c)||c;
  const title=t('Assistente agrícola','Crop assistant');
  const top=box(host,'top');
  btn(top,'‹ '+t('Início','Home'),back,'ag-back');
  el(top,'h2',title);
  const change=codexNavigation.header(host,el,top,date(c.today)+t(' • Saldo livre • ',' • Free gold • ')+fmt(c.money)+'g');
  const {rows}=summary(c);
  const crops=(c.goals?.planting||[]).filter(p=>p.phases?.length&&p.days>0&&p.name)
   .sort((a,b)=>a.name.localeCompare(b.name));
  const toolbar=box(host,'ag-tabs');
  const panel=box(host,'ag-panel');
  const fieldTab=btn(toolbar,t('Minha lavoura','My crops'),()=>show(false),'ag-plots');
  const calcTab=btn(toolbar,t('Calcular plantio','Planting calculator'),()=>show(true),'ag-calc');
  const labels={ready:t('Colher hoje','Harvest now'),dry:t('Regar','Water'),urgent:t('Regar hoje!','Water today!'),
   lost:t('Fora do prazo','Too late'),tight:t('Regue todos os dias','Water every day'),growing:t('Crescendo','Growing')};
  function task(label,day,hint,deadline){
   return {title:label,kind:'',key:'',goal:1,project:title,day,hint,deadline};
  }
  function show(calc,seed){
   change(calc?'calc':'plots',calc?calcTab.textContent:t('Lavoura','Crops'));
   fieldTab.setAttribute('aria-pressed',String(!calc));calcTab.setAttribute('aria-pressed',String(calc));
   panel.replaceChildren();
   if(calc)calculator(seed);else plots();
  }
  function plots(){
   const totals=box(panel,'ag-stats');
   for(const [key,n] of [[t('Plantas vivas','Living plants'),count(rows)],[t('Para colher','Ready'),count(rows.filter(x=>!x.left))],
    [t('Para regar','Need water'),count(rows.filter(x=>x.dry))],[t('Fora do prazo','Too late'),count(rows.filter(x=>x.loss))]]){
    const stat=box(totals,'ag-stat'+(totals.childElementCount===3&&n?' attention':''));el(stat,'strong',fmt(n));el(stat,'span',key);
   }
   if(!rows.length){
    box(panel,'empty',c.goals?.plots?t('Nenhum cultivo identificado no solo. Experimente a calculadora.','No crops detected in soil. Try the calculator.'):t('Reabra o Codex para ler a lavoura.','Reopen the Codex to scan your crops.'));
    return;
   }
   const controls=box(panel,'ag-controls');
   const filter=select(controls,t('Mostrar','Show'),[['all',t('Todos','All')],['dry',t('Para regar','Need water')],['ready',labels.ready],['risk',t('Em risco','At risk')]],'all');
   const search=field(controls,t('Cultivo ou local','Crop or place'),'');
   box(panel,'sub',t('A data da colheita presume rega diária. Plantas nas mesmas condições aparecem juntas.','Assumes daily watering and prompt harvest. Each row groups plants in the same conditions.'));
   const list=box(panel,'ag-list');
   function update(){
    list.replaceChildren();
    const visible=rows.filter(x=>norm(x.name+' '+x.place).includes(norm(search.value))&&
     ({all:true,dry:x.dry,ready:!x.left,risk:x.slack<=0})[filter.value]);
    if(!visible.length)box(list,'empty',t('Nenhum cultivo neste filtro.','No matching crops.'));
    for(const x of visible){
     const line=box(list,'ag-row '+x.risk);
     const plant=box(line,'ag-plant');el(plant,'strong',x.count+' × '+x.name);
     el(plant,'div',[x.place,x.sheltered?t('Sem limite de estação','Season-free'):'',x.accelerated?t('Acelerado','Boosted'):''].filter(Boolean).join(' • '));
     const timing=box(line,'ag-time');
     el(timing,'strong',x.loss?labels.lost:dayLabel(c,x.first));
     const details=x.loss?t('Faltam ','Needs ')+x.left+t(' dias • restam ',' days • remaining ')+Math.max(0,x.end-c.today)+(x.dry?t(' • seco',' • dry'):''):
      [labels[x.risk],x.regrow>0?harvestCount(x.cycles)+t(' até ',' by ')+date(x.end):'',x.slack===0&&x.left===0?t('Último dia','Last day'):''].filter(Boolean).join(' • ');
     el(timing,'div',details);
     const actions=box(line,'ag-buttons');
     if(c.goals?.atlas)btn(actions,t('Mapa','Map'),()=>openAdvisor(9,x.key));
     if(!x.loss)btn(actions,t('Lembrar','Remind'),()=>review([task(t('Colher ','Harvest ')+x.name+' • '+x.place+' • '+date(x.first),x.first,
      t('Previsão com rega em dia','Estimate with daily watering'),x.continuous?null:x.end)]),'ag-remind');
     if(crops.some(p=>p.seed===x.seed))btn(actions,t('Simular','Simulate'),()=>show(true,x.seed),'ag-sim');
    }
   }
   filter.onchange=search.oninput=update;update();
  }
  function calculator(seed){
   if(!crops.length){box(panel,'empty',t('Dados de sementes indisponíveis.','Seed data unavailable.'));return}
   const form=box(panel,'ag-form');
   const initial=seed||rows[0]?.seed;
   const crop=select(form,t('Cultivo e semente','Crop and seed'),crops.map(x=>[x.seed,x.name+' • '+x.seedName]),
     crops.find(p=>p.seed===initial)?.seed||crops.find(p=>p.seasons.includes(season(c.today)))?.seed||crops[0].seed);
   crop.className='ag-seed';
   const place=select(form,t('Local','Location'),[['field',t('Ao ar livre','Outdoors')],['protected',t('Estufa ou ilha','Greenhouse or island')]],'field');
   function number(label,v,min,max,cls){
    const n=field(form,label,v);n.type='number';n.min=min;n.max=max;n.step=1;n.className=cls;return n;
   }
   const offset=number(t('Plantar daqui a quantos dias?','Plant in how many days?'),0,0,112,'ag-offset');
   const qty=number(t('Quantidade de pés','Plants'),1,1,99999,'ag-qty');
   const price=number(t('Preço por semente (g)','Seed price (g)'),'',0,999999,'ag-price');
   price.placeholder=t('Opcional','Optional');
   const speed=select(form,t('Acelerador','Speed boost'),[[0,t('Nenhum','None')],[.1,'10%'],[.25,'25%'],[.33,'33%']],0);
   const bonus=check(form,t('Profissão • crescimento +10%','Agriculturist • +10% growth'),!!c.goals.agriculturist);
   const water=check(form,t('Irrigado junto à água','Irrigated near water'),false);
   const result=box(panel,'ag-result');result.setAttribute('aria-live','polite');
   function update(){
    const p=crops.find(x=>x.seed===crop.value);
    water.parentElement.hidden=!p.paddy;
    result.replaceChildren();
    if([offset,qty,price].some(n=>!n.validity.valid||(!n.value&&n!==price))){
     box(result,'warning',t('Confira os valores. Use dias de 0 a 112 e quantidades de 1 a 99.999.','Check values. Use 0–112 days and 1–99,999 plants.'));return;
    }
    const quantity=+qty.value;
    const r=calculate(c,p,{offset:+offset.value,quantity,price:price.value===''?null:+price.value,speed:+speed.value,
     profession:bonus.checked,water:water.checked,sheltered:place.value==='protected'});
    const status=box(result,'ag-status'+(r.loss?' blocked':''));
    el(status,'strong',!r.valid?t('Fora da estação','Out of season'):r.loss?t('Não amadurece a tempo','Too late to mature'):
     t('Primeira colheita • ','First harvest • ')+date(r.first));
    el(status,'div',t('Plantio • ','Planting • ')+date(r.start)+' • '+r.days+t(' dias de crescimento',' days to mature'));
    if(r.next!=null)el(status,'div',t('Próximo plantio viável • ','Next viable planting • ')+date(r.next));
    if(r.deadline!=null&&r.deadline>=0&&r.deadline>=r.start-r.start%28)el(status,'div',t('Último plantio • ','Plant by • ')+date(r.deadline));
    if(!r.loss&&p.regrow>0)el(status,'div',harvestCount(r.cycles)+t(' até ',' by ')+date(r.end)+t(' • intervalo de ',' • every ')+p.regrow+t(' dias',' days'));
    if(!r.loss&&p.regrow>0&&r.end>r.start-r.start%28+27){
     const remaining=r.start-r.start%28+27-r.first;
     el(status,'div',t('Na estação do plantio • ','In the planting season • ')+harvestCount(remaining<0?0:1+Math.floor(remaining/p.regrow)));
    }
    if(!r.loss&&!(p.regrow>0))el(status,'div',t('Uma colheita por plantio','One harvest per planting'));
    const costs=box(result,'ag-cost');
    el(costs,'div',t('Sementes livres • ','Free seeds • ')+fmt(r.stock)+t('   |   Comprar • ','   |   Buy • ')+fmt(r.buy));
    if(r.cost!=null){
     el(costs,'div',t('Custo • ','Cost • ')+fmt(r.cost)+'g'+(r.cost>c.money?t('   |   Faltam ','   |   Short by '):t('   |   Sobra • ','   |   Left • '))+fmt(Math.abs(c.money-r.cost))+'g');
     if(+price.value)el(costs,'div',t('Com o saldo e o estoque • até ','With funds and stock • up to ')+fmt(r.stock+Math.floor(c.money/+price.value))+t(' pés',' plants'));
    }
    if(!r.loss)btn(result,t('Revisar plantio e colheita','Review planting and harvest'),()=>{
     const tasks=[task(t('Plantar ','Plant ')+quantity+' × '+p.name+' • '+date(r.start),r.start,p.seedName,r.deadline),
      task(t('Colher ','Harvest ')+p.name+' • '+date(r.first),r.first,t('Estimativa • rega diária','Estimate • daily watering'),r.continuous?null:r.end)];
     review(tasks);
    },'primary ag-review');
    box(result,'sub',t('Simulação com rega diária, sem replantio. Em áreas sem estação, contamos 28 dias. O custo inclui apenas sementes em falta. Confira acesso, preço e espaço.','Assumes daily watering and no replanting. Season-free areas use 28 days. Cost covers missing seeds only. Check access, price and space.'));
   }
   form.oninput=update;form.onchange=update;update();
  }
  show(!!initialSeed,initialSeed);
 }
 window.agriculture={growth,forecast,calculate,read,summary,notices,render};
})();
