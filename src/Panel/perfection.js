(() => {
 const host=document.getElementById('perfection'), pt=document.documentElement.lang.startsWith('pt');
 const t=(a,b)=>pt?a:b;
 const names={
  ship:t('Produtos enviados','Produce shipped'),obelisk:t('Obeliscos','Obelisks'),clock:t('Relógio de Ouro','Gold Clock'),
  guild:t('Protetor do Vale','Monster Slayer Hero'),friends:t('Grandes amizades','Great Friends'),level:t('Nível do fazendeiro','Farmer level'),
  stars:t('Frutas-Estrela','Stardrops'),cook:t('Pratos preparados','Recipes cooked'),craft:t('Itens fabricados','Recipes crafted'),
  fish:t('Peixes capturados','Fish caught'),nuts:t('Nozes douradas','Golden Walnuts'),
  'Water Obelisk':t('Obelisco da Água','Water Obelisk'),'Earth Obelisk':t('Obelisco da Terra','Earth Obelisk'),
  'Desert Obelisk':t('Obelisco do Deserto','Desert Obelisk'),'Island Obelisk':t('Obelisco da Ilha','Island Obelisk'),
  'Gold Clock':t('Relógio de Ouro','Gold Clock'),CF_Fair:t('Feira do Vale do Orvalho','Stardew Valley Fair'),
  CF_Fish:t('Carta do Willy','Letter from Willy'),CF_Mines:t('Minas • andar 100','Mines • floor 100'),
  CF_Sewer:t('Krobus • Esgoto','Krobus • Sewers'),museumComplete:t('Museu completo','Complete museum'),
  CF_Spouse:t('Cônjuge ou colega de quarto','Spouse or roommate'),CF_Statue:t('Bosque Secreto • estátua','Secret Woods • statue')
 };
 const hints={'Water Obelisk':t('Praia','Beach'),'Earth Obelisk':t('Montanha','Mountain'),'Desert Obelisk':t('Deserto','Desert'),
  'Island Obelisk':t('Ilha Gengibre','Ginger Island'),'Gold Clock':t('Evita detritos e preserva cercas','Prevents debris and fence decay')};
 let data,open=false,missing=true;
 const expanded=new Set();
 function el(parent,tag,text,cls){
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  parent.append(n); return n;
 }
 function bar(parent,value){
  el(el(parent,'span',null,'track'),'i').style.width=Math.min(100,value*100)+'%';
 }
 const pct=n=>(Math.floor(Math.min(1,n)*1000+1e-6)/10).toLocaleString(pt?'pt-BR':'en')+'%';
 function wiki(parent,text,topic,done=false){
  const a=el(parent,'a',text,done?'done':'');
  a.href='{{origin}}mediawiki/index.php?search='+encodeURIComponent(topic)+'&go=Go';
 }
 function render(){
  host.replaceChildren();
  document.body.classList.toggle('tracking',open);
  if(!data){el(host,'p',t('Perfeição indisponível • reabra o Codex','Perfection unavailable • reopen Codex'));return}
  const {score,goals,waivers}=data;
  const change=()=>{open=!open;render();scrollTo(0,0)};
  if(!open){
   const b=el(host,'button',t('Perfeição','Perfection'),'banner');
   bar(b,score);el(b,'span',pct(score)+'  ›');b.onclick=change;return;
  }
  const tools=el(host,'div',null,'tools');
  el(tools,'button','‹ {{1}}').onclick=change;
  el(tools,'strong',t('Perfeição','Perfection'));
  const label=el(tools,'label'),box=el(label,'input');
  box.type='checkbox';box.checked=missing;label.append(t(' Só o que falta',' Missing only'));
  box.onchange=()=>{missing=box.checked;render()};
  const pair=el(host,'div',null,'pair');
  const partial=(waivers+goals.reduce((sum,g)=>sum+g.weight*g.current/Math.max(1,g.total),0))/100;
  for(const [title,value] of [[t('No jogo','In game'),score],[t('Com progresso parcial','Partial estimate'),partial]]){
   const cell=el(pair,'div',title+' • '+pct(value));bar(cell,value);
  }
  el(host,'p',t('O jogo só soma os pontos da Guilda e das Frutas-Estrela quando você completa cada grupo. A estimativa inclui o que você já conseguiu.','The game awards Guild and Stardrop points only for full sets. The estimate counts each Guild goal and Stardrop.')+
    (waivers?t(' Dispensas',' Waivers')+' +'+waivers+'%':''));
  el(host,'p',t('Abra uma categoria para ver o que falta. Use + para criar uma tarefa ou clique no nome para consultar a wiki.','Open a category to see what’s missing. Use + to create a task or click a name to open the wiki.'),'note');
  const shown=goals.filter(g=>!missing||g.current<g.total);
  if(!shown.length)el(host,'p',t('★ Todas as metas concluídas!','★ All goals complete!'),'done');
  for(const g of shown){
   const d=el(host,'details'),s=el(d,'summary'),done=g.current>=g.total;
   el(s,'span',(done?'✓ ':'')+names[g.id],'title'+(done?' done':''));
   el(s,'span',g.weight+'%','weight').title=t('Peso na perfeição','Perfection weight');
   bar(s,g.current/Math.max(1,g.total));
   el(s,'span',g.current+'/'+g.total);
   el(s,'span',pct(g.current/Math.max(1,g.total)));
   if(g.farmer)el(d,'p',t('Melhor resultado de ','Best result by ')+g.farmer,'note');
   if(!done && window.diaryAdd){
    const add=el(d,'button',t('Acompanhar no Diário','Track in diary'));
    add.onclick=()=>window.diaryAdd(g,null,names[g.id]);
    if(g.entries.length){
     const plan=el(d,'button',t('Sugerir tarefas','Suggest tasks'));
     plan.onclick=()=>window.diaryAdd(g,null,names[g.id],true);
    }
   }
   const list=el(d,'div',null,'rows');
   if(!g.entries.length)wiki(list,g.id==='level'?t('Aumente suas cinco habilidades','Raise your five skills'):t('Guia da Ilha Gengibre','Ginger Island guide'),
     g.id==='level'?t('Habilidades','Skills'):names.nuts);
   for(const row of g.entries){
    const complete=row.current>=row.total;
    if(missing&&complete)continue;
    const name=Object.hasOwn(names,row.name)?names[row.name]:row.name;
    const detail=row.total>1?' • '+row.current+'/'+row.total:(hints[row.name]?' → '+hints[row.name]:'');
    const cell=el(list,'div',null,'pitem');
    if(!complete && window.diaryAdd){
     const plus=el(cell,'button','+');plus.title=t('Adicionar ao diário','Add to diary');
     plus.ariaLabel=plus.title+' • '+name;plus.onclick=()=>window.diaryAdd(g,row,name);
    }
    wiki(cell,(complete?'✓ ':'')+name+detail,g.id==='stars'?t('Fruta-estrela','Stardrop'):name,complete);
   }
   d.open=expanded.has(g.id);
   d.ontoggle=()=>{if(d.isConnected)d.open?expanded.add(g.id):expanded.delete(g.id)};
  }
 }
 window.updatePerfection=value=>{data=value;window.perfection={data,names,close(){if(open){open=false;render()}}};render()};
})();
