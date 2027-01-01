(() => {
 const {t,norm,fishInfo}=window.planner;
 const seasons=[t('Primavera','Spring'),t('Verão','Summer'),t('Outono','Fall'),t('Inverno','Winter')];
 const name=id=>id==='museum'?t('Museu','Museum'):t('Centro Comunitário','Community Center');
 function identify(text){
  const s=norm(text);
  if(/centro comunitario|community cent|conjuntos|bundles/.test(s))return 'center';
  if(/museu|gunther/.test(s))return 'museum';
 }
 function calendar(day){
  return seasons[Math.floor(day/28)%4]+' '+(day%28+1)+' • '+t('Ano ','Year ')+(Math.floor(day/112)+1);
 }
 function build(c,id){
  c=window.stockroom?.available(c)||c;
  const f=c.goals,project=name(id),all=[],limit=[3,5,8][c.state.mode];
  if(!f)return {project,rows:[],message:t('Reabra o diário para atualizar a fazenda.','Reopen the diary to refresh the farm.')};
  const items=new Map(c.items),year=f.year,season=Math.floor(c.today/28)%4;
  const labels={spring:0,summer:1,fall:2,winter:3};
  const count=(key,quality=0,bag=false)=>(f.stock[key]||[]).reduce((n,[qty,q,source])=>n+(q>=quality&&(!bag||!source)?qty:0),0);
  function available(key,amount=1,quality=0){
   if(count(key,quality)<amount)return '';
   if(count(key,quality,true)>=amount)return t('Na mochila','In backpack');
   const grouped=new Map();
   for(const [n,q,source] of f.stock[key])if(q>=quality)grouped.set(source,(grouped.get(source)||0)+n);
   const spots=[...grouped].sort((a,b)=>a[0]-b[0]);
   const enough=spots.find(x=>x[1]>=amount);
   return (enough?[enough]:spots).map(([loc,n])=>{
    const label=!loc?t('Mochila','Backpack'):loc===1?t('Confira os baús da fazenda','Check farm chests'):
      t('Baú • ','Chest • ')+(f.sources?.[loc]||t('Outro local','Other location'));
    return label+(enough?'':' × '+n);
   }).join(' + ');
  }
  const nextSeason=valid=>{
   for(let i=1;i<=4;i++)if(valid.includes((season+i)%4))return c.today+28*i+1-c.day;
   return c.today;
  };
  const pending=new Set(c.state.tasks.filter(x=>!x.done).map(x=>x.kind+':'+x.key));
  const waiting=new Set(c.state.tasks.filter(x=>!x.done).map(x=>norm(x.title)));
  let progress='',message='',existing=0;
  const push=(title,kind,key,rank,hint,day=c.today,group='',extra={})=>{
   if((kind&&pending.has(kind+':'+key))||(!kind&&waiting.has(norm(title)))){existing++;return}
   all.push({title:title.slice(0,140),kind,key,goal:1,project,rank,hint,day,group,...extra});
  };
  const closed=c.festival || c.time>=1800;
  const geodeFloors={'(O)535':1,'(O)536':41,'(O)537':81,'(O)749':1};
  if(id==='museum'){
   const m=f.museum;
   const donated=m.total-m.missing.length;
   progress=donated+'/'+m.total+t(' doações',' donations');
   const inStock=m.missing.filter(x=>count(x.key)>0).length;
   message=!m.missing.length?t('Acervo completo!','Collection complete!'):
    inStock+t(' na mochila ou nos baús',' in your backpack or chests')+
    t('. Os achados em geodos e escavações são aleatórios.','. Geode and digging results vary.');
   const geodes=Object.keys(geodeFloors).reduce((n,key)=>n+count(key),0);
   if(geodes&&m.missing.length)message+=' '+geodes+t(' geodos • abrir todos custa ',' geodes • opening all costs ')+(geodes*25)+'g.';
   const grouped=new Map();
   for(const row of m.missing){
    const owned=available(row.key),group=row.artifact?t('Artefatos','Artifacts'):t('Minerais','Minerals');
    const sources=(row.geodes||[]).slice().sort((a,b)=>Number(count(b)>0)-Number(count(a)>0));
    const geode=sources.find(k=>count(k)>0);
    const places=(row.places||[]).filter(x=>f.desert||!['deserto','desert'].includes(norm(x)));
    let rank=5,hint='',day=c.today;
    if(owned){
     rank=0;hint=owned;
     if(closed){day++;hint+=t(' • Confira a abertura do museu amanhã',' • Check museum hours tomorrow')}
    }else if(geode){
     rank=2;hint=t('Possível em ','Possible from ')+(items.get(geode)||geode);
     for(const key of new Set(sources.filter(k=>count(k)>0))){
      if(!grouped.has(key))grouped.set(key,[]);
      grouped.get(key).push(row.name);
     }
    }else if(places.length){
     rank=3;hint=t('Use a enxada nos pontos de artefato • ','Dig artifact spots • ')+places.slice(0,3).join(', ');
    }else if(sources.length){
     const src=sources[0],floor=geodeFloors[src];
     rank=floor && c.mine>=floor?3:5;
     hint=t('Procure ','Look for ')+sources.slice(0,2).map(x=>items.get(x)||x).join(t(' ou ',' or '));
     if(floor)hint+=t(' • Minas a partir do andar ',' • Mines from floor ')+floor;
     if(src==='(O)275'&&!f.desert)hint+=t(' • Planeje liberar o ônibus para o deserto',' • Work toward unlocking the desert bus');
    }else{
     hint=row.artifact?t('Confira a origem deste artefato na wiki','Check the wiki for this artifact'):
       t('Explore as minas e procure minérios de gemas','Explore the mines for gem nodes');
     if(!row.artifact && c.mine>0)rank=4;
    }
    push(t('Doar ','Donate ')+row.name,'museum',row.key,rank,hint,day,group,{wiki:row.name,source:owned?null:geode});
   }
   let funds=c.money;
   for(const [key,targets] of grouped){
    const qty=Math.min(count(key),Math.floor(funds/25)),label=items.get(key)||key;
    if(qty>0){
     funds-=25*qty;
     push(t('Levar a Clint • ','Take to Clint • ')+qty+' × '+label,'','',1,
       available(key,qty)+' • '+qty+' × 25g'+t(' • Pode revelar ',' • May reveal ')+targets.slice(0,3).join(', '),
       c.today+Number(c.festival||c.time>=1600),t('Preparação','Preparation'),{wiki:label});
    }else if(c.money<25)push(t('Reservar 25g para Clint','Save 25g for Clint'),'money','',2,label,c.today,t('Preparação','Preparation'),{goal:25});
   }
  }else{
   if(f.joja)return {project,rows:[],message:t('Você escolheu a rota Joja. Os conjuntos do Centro não estão disponíveis.','The Joja route is active. Center bundles are unavailable.')};
   const bundles=c.bundles||[],completed=f.completed||0;
   progress=completed+'/'+(completed+bundles.length)+t(' conjuntos',' bundles');
   if(f.centerDone||!bundles.length)return {project,rows:[],progress,message:t('Todos os conjuntos do Centro foram entregues.','All Center bundles were delivered.')};
   const areas=[t('Despensa','Pantry'),t('Artesanato','Crafts Room'),t('Aquário','Fish Tank'),t('Caldeira','Boiler Room'),t('Cofre','Vault'),t('Mural','Bulletin Board')];
   const spent=new Map();
   let budget=c.money;
   // Unpaid contributions already in the diary still draw on this balance.
   if(!c.netStock)for(const b of bundles){
    for(const x of b.choices||[]){
     if(x.id==='gold' && (pending.has('bundle:'+b.key)||pending.has('slot:'+b.key+'/'+x.index+'/'+b.goal)))
      budget=Math.max(0,budget-x.count);
    }
   }
   const qualityLabel=q=>({1:t('prata','silver'),2:t('ouro','gold'),4:t('irídio','iridium')})[q]||'';
   message=t('Priorize as entregas prontas e os cultivos com prazo curto.','Start with ready donations and time-sensitive crops.');
   if(!f.canRead){
    const wizard=f.wizard?t('Visitar o Mago para ler os conjuntos','Visit the Wizard to read bundles'):t('Examinar o pergaminho no Centro Comunitário','Inspect the scroll at the Community Center');
    const day=Math.max(c.today,4);
    push(wizard,'','',-1,f.wizard?t('Confira a carta do Mago.','Check the Wizard’s letter.'):t('Se o Centro estiver fechado, entre na cidade pelo ponto de ônibus em um dia seco, das 8h às 13h.','If locked, enter town from the bus stop on a dry day between 8am and 1pm.'),day,t('Acesso','Access'));
   }
   const cropById=new Map(f.planting.map(p=>[p.key,p]));
   function assess(x){
    const code=x.id.slice(3),q=x.quality||0;
    if(x.id==='gold')return {rank:budget>=x.count?0:5,hint:budget>=x.count?t('Pagamento pendente • saldo suficiente','Payment pending • enough gold'):t('Faltam após as contribuições anteriores • ','Short after prior payments • ')+(x.count-budget)+'g'};
    const stock=available(x.id,x.count,q);
    if(stock && (spent.get(x.id)||0)+x.count<=count(x.id,q))return {rank:0,hint:stock};
    const lost=f.plots&&window.agriculture?f.plots.reduce((total,{plot:p,count})=>
     p.key===x.id&&agriculture.forecast(c.today,p.left,p.regrow,p.seasons,p.sheltered).loss?total+count:total,0):0;
    const planted=Math.max(0,(f.crops[x.id]||0)-lost);
    if(planted>=x.count && !q)return {rank:1,hint:t('Já plantado • aguarde a colheita','Already planted • wait for harvest')};
    if(code==='90')return {rank:f.desert?2:5,hint:f.desert?t('Colete no Deserto','Forage in the Desert'):t('Conserte o ônibus para coletar no Deserto','Repair the bus to forage in the Desert')};
    const crop=cropById.get(x.id);
    if(crop){
     const seeded=count(crop.seed)>0;
     const cabbage=code==='266'&&year===1&&!seeded;
     const valid=crop.seasons;
     let day=c.today;
     let remaining=28-c.day;
     if(!f.greenhouse){
      for(let i=1;i<4&&valid.includes((season+i)%4);i++)remaining+=28;
      if(!valid.includes(season)||remaining<crop.days)day=nextSeason(valid);
     }
     if(cabbage)day=Math.max(day,140);
     const deadline=!f.greenhouse&&valid.length<4&&day===c.today&&planted<x.count
      ?c.today+remaining-crop.days:null;
     const hint=[deadline===c.today?t('Último dia para plantar sem aceleradores','Last planting day without speed boosts'):'',
       planted?t('Pés plantados • ','Plants growing • ')+planted:'',
       cabbage?t('Ano 1 • procure no Carrinho de Viagem. Sementes em Pierre no verão do ano 2','Year 1 • check the Traveling Cart. Pierre sells seeds in summer of year 2'):
       seeded?t('Use as sementes disponíveis','Use available seeds'):t('Consiga sementes','Get seeds'),
       f.greenhouse?t('Pode usar a estufa','Greenhouse available'):'',
       crop.days+t(' dias de crescimento',' days to grow'),
       q?t('Plante mais com fertilizante. A qualidade varia','Plant extra with fertilizer. Quality varies'):'',
       deadline!=null&&deadline!==c.today?t('Plante até dia ','Plant by day ')+(deadline%28+1)+' • '+calendar(deadline)+t(' (estimativa sem aceleradores)',' (estimate without speed boosts)'):''].filter(Boolean).join(' • ');
     return {deadline,rank:day>c.today?6:q&&planted<x.count?1:deadline!=null&&deadline-c.today<=3?1:2,day,hint};
    }
    const w=c.windows[x.name];
    if(w){
     const info=fishInfo(c,x.name);
     const valid=String(w.seasons||'').split(' ').map(y=>labels[y]).filter(Number.isInteger);
     const day=valid.length&&!valid.includes(season)?nextSeason(valid):c.today;
     if(code==='164'&&!f.desert)return {rank:5,hint:t('Conserte o ônibus para pescar no deserto','Repair the bus to fish in the desert')};
     const retry=day===c.today&&info.rank===1;
     const tomorrowValid=valid.includes(Math.floor((c.today+1)/28)%4);
     const target=retry?(tomorrowValid?c.today+1:nextSeason(valid)):day;
     const hint=[info.hint,retry?t('Confira o clima e o horário nessa data','Check weather and time on that date'):'',
      !c.hasRod?t('Leve uma vara de pesca','Bring a fishing rod'):''].filter(Boolean).join(' • ');
     return {rank:info.rank<1&&c.hasRod?2:target>c.today?6:4,hint,day:target};
    }
    const spots=f.forage.filter(y=>y.key===x.id);
    if(spots.length){
     const now=spots.filter(y=>y.season===season);
     const usable=now.length?now:spots;
     return {rank:now.length?2:6,day:now.length?c.today:nextSeason(spots.map(y=>y.season)),
      hint:t('Coletar • ','Forage • ')+[...new Set(usable.map(y=>y.place))].slice(0,3).join(', ')};
    }
    const coop=['174','182','438','444','442'].includes(code);
    const barn=['186','436','440','430','432'].includes(code);
    if(coop||barn){
     const built=f.structures.some(v=>v.includes(coop?'Coop':'Barn'));
     return {rank:built?3:5,hint:built?t('Confira os animais e produtos da fazenda','Check livestock and farm products'):
      coop?t('Planeje construir um galinheiro com a Robin','Plan a coop with Robin'):t('Planeje construir um celeiro com a Robin','Plan a barn with Robin')};
    }
    const floor=({'334':1,'335':41,'336':81,'80':81,'84':1,'86':41,'82':1,'62':41,'536':41})[code];
    if(floor)return {rank:c.mine>=floor?3:5,hint:t('Minas • explore a partir do andar ','Mines • explore from floor ')+floor};
    return {rank:4,hint:t('Confira a origem na wiki e reserve para o conjunto','Check the wiki and save for the bundle')};
   }
   for(const b of bundles.slice().sort((a,b)=>b.ready-a.ready||b.value/b.goal-a.value/a.goal)){
    const lock=Math.max(0,([1,0,1,2,4,3][b.area]||0)-completed);
    const needed=b.goal-b.value;
    const already=(b.choices||[]).filter(x=>pending.has('slot:'+b.key+'/'+x.index+'/'+b.goal)).length;
    if(already>=needed||pending.has('bundle:'+b.key)){existing+=already||1;continue}
    const choices=(b.choices||[]).filter(x=>!pending.has('slot:'+b.key+'/'+x.index+'/'+b.goal)).map(x=>({x,...assess(x)})).sort((a,b)=>a.rank-b.rank||(a.day||c.today)-(b.day||c.today));
    for(const [i,row] of choices.entries()){
     const {x}=row,optional=i>=needed-already;
     if(x.id==='gold' && row.rank===0)budget-=x.count;
     if(!optional && x.id!=='gold'){
      if(row.rank===0 && (spent.get(x.id)||0)+x.count>count(x.id,x.quality)){row.rank=4;row.hint=t('Reserve outra unidade para este conjunto','Set aside more for this bundle')}
      if(row.rank===0)spent.set(x.id,(spent.get(x.id)||0)+x.count);
     }
     const qty=x.id!=='gold'&&x.count>1?x.count+' × ':'';
     const label=qty+x.name+(qualityLabel(x.quality)?' ('+qualityLabel(x.quality)+')':'');
     const action=row.rank===0&&!lock&&f.canRead?t('Entregar ','Deliver '):t('Reservar ','Set aside ');
     if(row.rank===2 && needed===1 && b.goal>1 && (row.day??c.today)===c.today)row.rank=0.5;
     const hint=[row.hint,needed===1&&b.goal>1?t('Última entrega do conjunto','Last item for the bundle'):'',lock?t('Para abrir a sala, conclua mais ','To unlock, finish ')+lock+t(' conjunto(s)',' more bundle(s)'):'',
      choices.length>needed-already?t('Escolha ','Choose ')+(needed-already)+t(' de ',' of ')+choices.length:''].filter(Boolean).join(' • ');
     push(action+label+' • '+(x.id==='gold'?areas[4]:b.name),'slot',b.key+'/'+x.index+'/'+b.goal,row.rank+(lock?2:!f.canRead&&row.rank===0?1:0),hint,row.day??c.today,
      (areas[b.area]||project)+' • '+b.name,{itemId:x.id,amount:x.count,last:needed===1&&b.goal>1,deadline:row.deadline,optional,wiki:x.id==='gold'?project:x.name,bundle:b.key,needed:needed-already});
    }
   }
  }
  all.sort((a,b)=>Number(a.optional||false)-Number(b.optional||false)||
   Number(b.deadline===c.today)-Number(a.deadline===c.today)||a.rank-b.rank||a.day-b.day);
  let selected=0;
  const seen=new Set();
  for(const row of all){
   const duplicate=seen.has(row.title);
   seen.add(row.title);
   if(duplicate && row.bundle!=null)row.title+=' ('+(+row.key.split('/')[1]+1)+')';
   row.selected=!row.optional && !row.source && row.day<=c.today+1 && selected<limit;
   if(row.selected)selected++;
  }
  if(existing)message+=' '+existing+t(' já no diário.',' already in the diary.');
  return {project,progress,message,rows:all};
 }
 // Online planning chooses among actions grounded in this snapshot.
 function brief(c,id,request){
  const plan=build(c,id),limit=[3,5,8][c.state.mode];
  const options=plan.rows.filter(r=>!r.optional&&!r.source&&r.rank<4&&r.day<=c.today+1);
  const ready=options.filter(r=>r.rank===0);
  if(id==='museum' && ready.length){
   ready.sort((a,b)=>Number(b.hint.includes(t('baús da fazenda','farm chests')))-Number(a.hint.includes(t('baús da fazenda','farm chests')))||a.hint.localeCompare(b.hint));
   options.splice(0,options.length,...ready,...options.filter(r=>r.rank===1));
  }
  const cards=new Map();
  let lines='';
  for(const row of options){
   const key=(id==='center'?'C':'M')+(cards.size+1);
   const line=key+' | '+row.title+' | '+row.hint+(row.day===c.today?'':' | '+calendar(row.day))+'\n';
   if(lines.length+line.length>2180)break;
   lines+=line;cards.set(key,row);
  }
  const prompt=[request.slice(0,400),plan.progress,calendar(c.today),c.rain?t('Chuva','Rain'):t('Sem chuva','No rain'),c.money+'g',
   t('Minas','Mines')+' '+c.mine,c.goals?.greenhouse?t('Estufa disponível','Greenhouse unlocked'):t('Sem estufa','No greenhouse'),
   plan.message.slice(0,230),lines.trim(),
   t('Escolha e ordene até ','Select and order up to ')+limit+
   t(' ações da lista para Stardew Valley. Priorize o que fecha conjuntos, os prazos e as doações no mesmo local. Evite gastar todo o saldo. Responda só com os códigos da lista em ordem, um por linha. O Diário exibirá o texto e os prazos correspondentes.',
   ' actions from this Stardew Valley list. Prioritize finishing bundles, deadlines and donations in the same place. Keep some gold. Return only list codes in order, one per line. The diary will show matching descriptions and dates.')].join('\n');
  return {plan,limit,cards,prompt};
 }
 function resolve(selection,text,today){
  const codes=[...new Set(String(text).toUpperCase().match(/\b[CM]\d{1,2}\b/g)||[])];
  const chosen=codes.map(code=>selection.cards.get(code)).filter(Boolean);
  const urgent=chosen.length?selection.plan.rows.filter(x=>!x.optional&&x.deadline===today):[];
  const rows=[...new Set([...urgent,...chosen])].slice(0,selection.limit);
  const tasks=rows.map(row=>{
   const {kind,key,goal,day,project}=row;
   return {kind,key,goal,day,project,deadline:row.deadline,title:row.title,hint:row.hint.slice(0,300)};
  });
  return {tasks,text:tasks.map(x=>(x.day-today)+' | '+x.title+' - '+x.hint).join('\n')};
 }
 window.projects={identify,build,name,calendar,brief,resolve};
})();
