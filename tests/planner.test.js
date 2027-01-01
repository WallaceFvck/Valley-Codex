const assert=require('node:assert/strict');
global.window=global;
global.document={documentElement:{lang:'pt-BR'}};
require('../src/Panel/planner.js');
const c=structuredClone(require('./diary-test.json'));
c.state.tasks=[];
c.hasRod=true;
c.items.unshift(['(O)388','Madeira']);
c.bundles=[{name:'Primavera',ready:1,missing:['✓ Batata'],value:2,goal:4,key:'0'}];
const fish={name:'Bagre',total:1,current:0,key:'(O)143'};
perfection={names:{fish:'Pesca'},data:{goals:[{id:'fish',total:1,current:0,entries:[fish]}]}};
c.windows.Bagre={id:'(O)143',times:'600 2400',seasons:'fall',weather:'rainy',places:['Floresta']};
const {detect,plan}=planner;
for(const [text,kind,key,goal] of [
 ['Pescar um Bagre após as 16h','species','(O)143',1],['Pescar 5 peixes','fish','',5],['Chegar ao andar 80 das minas','mine','',80],
 ['Juntar 30 madeiras de lei','item','(O)709',30],['Ter 10.000 ouros','money','',10000],
 ['Presentear Abigail','gift','Abigail',1],['Fabricar 10 aspersores','craft','Sprinkler',10],
 ['Construir um galinheiro','building','Coop',1],['Ler uma carta','','',1]
])assert.deepEqual(detect(c,text),{kind,key,goal},text);
const morning=plan(c,'Planejar o dia');
assert.equal(morning[0].kind,'gift');
assert.ok(morning.some(t=>t.kind==='bundle'));
assert.equal(plan(c,'Centro Comunitário')[0].goal,4);
assert.equal(plan(c,'Pesca')[0].key,'fish|(O)143');
assert.match(plan(c,'Pesca')[0].title,/Floresta/);
for(const mode of [0,1,2]){
 c.state.mode=mode;
 assert.ok(plan(c,'').length<=[3,5,8][mode]);
 assert.ok(plan(c,'Organizar a semana').some(x=>x.day>c.today));
}
c.state.tasks=[{title:'Manual',id:'abc',day:c.today}];
assert.equal(plan(c,'Reorganizar para amanhã')[0].day,c.today+1);
assert.equal(c.state.tasks[0].day,c.today);
const start={...c,today:0,day:1,mine:0,hasRod:false,goals:{canRead:false,completed:0},rain:false,season:'spring'};
assert(!plan(start,'Planejar o dia').some(x=>['fish','bundle','mine'].includes(x.kind)));
assert(plan(start,'Organizar a semana').some(x=>x.day===1&&x.title.includes('Willy')));
assert(plan({...start,hasRod:true},'Planejar o dia').some(x=>x.kind==='fish'));
assert.equal(plan(start,'Minas')[0].day,4);
assert.deepEqual(planner.readTasks('Aqui está\n**0 | Colher**\n• 1 | Pescar\n| Dia 2 | Visitar o museu |\n1 | Pescar\nFim',true),[
 {title:'Colher',offset:0},{title:'Pescar',offset:1},{title:'Visitar o museu',offset:2}
]);
assert.equal(planner.readTasks('Visitar a praia\nConversar com Willy').length,2);
const ai={...start,goals:{museum:{missing:[{name:'Esmeralda',key:'(O)60'},{name:'Ânfora Quebrada',key:'(O)100'}]}}};
assert.deepEqual(detect(ai,'Ir ao Museu (8h às 18h) para doar a Esmeralda da mochila'),{kind:'museum',key:'(O)60',goal:1});
assert.equal(detect(ai,'Doar a Esmeralda e a Ânfora Quebrada no Museu').kind,'');
assert.equal(detect(ai,'Na Primavera 5, explorar os andares iniciais das Minas').kind,'');
assert.equal(detect(ai,'Às 9h pagar 75g para abrir 3 Geodos').kind,'');
assert.equal(detect(ai,'No dia 5 chegar ao andar 20 das minas').goal,20);
assert.equal(detect(ai,'Plantar as sementes e regar todas as plantações').kind,'');
const longTitle='Visitar a praia e verificar os pontos de artefato. '.repeat(4).trim();
assert.equal(planner.readTasks('0 | '+longTitle,true)[0].title,longTitle);
assert.deepEqual(detect(ai,'Doar 1× Esmeralda ao Museu, perto do Ferreiro, entre 8h e 18h.'),{kind:'museum',key:'(O)60',goal:1});
console.log('Planner OK');
