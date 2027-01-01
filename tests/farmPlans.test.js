const assert=require('node:assert/strict');
global.window=global;
global.document={documentElement:{lang:'pt'}};
require('../src/Panel/planner');
require('../src/Panel/projects');
require('../src/Panel/farmPlans');
const row=(key,current=0,total=1)=>({key,name:key,current,total});
const entries={
 fish:[row('Polvo'),row('Atum',1),row('Chuva'),row('Bloqueado')],
 guild:[row('Insects',99,80),row('Skeletons',29,50),row('Mummies',1,100)],
 friends:[row('Gus',1,10),row('Jas',3,8)],
 cook:[row('Ovo'),row('Omelete'),row('Secreta')],
 craft:[row('A'),row('B')]
};
global.perfection={data:{score:.0923,goals:Object.entries(entries).map(([id,entries])=>({id,entries,current:0,total:entries.length}))}};
const fish={times:'600 1300',places:['Praia'],weather:'both',seasons:'summer'};
const egg={name:'Ovo',count:1,items:['egg']};
const c={today:35,season:'summer',time:600,hasRod:true,birthday:'Gus',people:[{id:'Gus',name:'Gus'}],quests:[],state:{mode:1,tasks:[]},
 windows:{Polvo:fish,Atum:fish,Chuva:{...fish,weather:'rainy'},Bloqueado:{...fish,places:[]}},
 goals:{stock:{egg:[[2,0,1]]},planning:{kitchen:true,cavern:true,contacts:{Gus:{},Jas:{}},
 recipes:{'cook|Ovo':[egg],'cook|Omelete':[egg,{name:'Leite',count:1,items:[]}],'craft|A':[{...egg,count:2}],'craft|B':[egg]}}}};
const rows=id=>farmPlans.build(c,id).rows;
assert.deepEqual(rows('fish').map(x=>x.key),['fish|Polvo']);
assert.equal(rows('guild').length,1);
assert.equal(rows('guild')[0].goal,39);
assert.deepEqual(rows('friends').map(x=>x.goal),[1,4]);
assert.equal(rows('cook').length,2);
assert.match(rows('cook')[1].hint,/Leite/);
assert.equal(rows('craft').length,1);
assert.equal(planner.plan(c,'Perfeição').length,5);
const b=farmPlans.brief(c,'all','Perfeição');
assert.equal(farmPlans.resolve(b,'T999 qualquer texto',35).tasks.length,0);
assert.deepEqual(farmPlans.resolve(b,'T1 t1 T2',35).tasks,[b.cards.get('T1'),b.cards.get('T2')]);
c.time=1300;
assert.equal(rows('fish').length,0);
c.goals.planning.kitchen=false;
assert.equal(rows('cook')[0].kind,'');
c.state.tasks=[{id:'a',title:'teste privado',day:35},{title:'aniversário',kind:'gift',key:'Gus',day:35},{title:'rotina',repeat:true,day:35}];
const move=farmPlans.brief(c,'move','Reorganizar para amanhã');
assert.ok(!move.prompt.includes('teste privado'));
assert.deepEqual(farmPlans.resolve(move,'T1',35).tasks.map(x=>[x.id,x.day]),[['a',36]]);
console.log('Farm plan checks passed');
