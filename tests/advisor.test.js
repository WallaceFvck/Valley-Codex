const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;global.document={documentElement:{lang:process.env.CODEX_TEST_LANG||'pt'}};
for(const f of ['planner','projects','farmPlans','stockroom','agriculture','operations','overview','advisor'])require('../src/Panel/'+f);
const sample=()=>structuredClone(require('./assistant.json'));
test('inventory and holds are not double counted for batch crafting',()=>{
 const c=sample(),book=stockroom.ledger(c),parts=c.goals.planning.recipes['craft|Chest'];
 assert.equal(book.entries.get('(O)388').available,275);
 assert.equal(advisor.maximum(parts,book),5);
 assert.equal(advisor.batch(parts,book,6).rows[0].missing,25);
});
test('interchangeable ingredients cannot reuse the same unit',()=>{
 const parts=[{count:2,items:['a','b']},{count:1,items:['a']}];
 const book={entries:new Map([['a',{available:2}],['b',{available:1}]])};
 assert.equal(advisor.maximum(parts,book),1);
 assert.equal(advisor.batch(parts,book,2).ok,false);
});
test('no known material means no production',()=>{
 assert.equal(advisor.maximum([{count:5,items:[]}],{entries:new Map()}),0);
});
test('seasonal profit respects replanting, available space and budget',()=>{
 const c=sample(),p=c.goals.planting.find(x=>x.seed==='(O)472');
 const sim=(d,cost=20)=>advisor.profit(c,p,100,120,d,cost,0,0);
 assert.equal(sim(3),null);assert.equal(sim(4).net,75);
 assert.equal(sim(8).net,150);assert.equal(sim(8).plants,2);assert.equal(sim(8,null),null);
 assert.equal(advisor.profit(c,p,100,120,12,20,0,84),null);
});
test('regrowth is charged once',()=>{
 const c=sample(),p=c.goals.planting.find(x=>x.seed==='(O)473');
 const v=advisor.profit(c,p,1000,10,27,60,0,0);
 assert.ok(v.cycles>1);assert.equal(v.plants,1);assert.equal(v.net,10*(p.sale*v.cycles-60));
});
test('priorities, deduplication, category muting and one day snooze',()=>{
 const c=sample(),a={title:'Ripe',rank:1,action:'agriculture'},b={title:'Ready',rank:7,action:'machines'};
 const rows=()=>advisor.prioritize(c,{alerts:[a,a],offers:[b]});
 assert.equal(rows().length,2);
 const prefs=c.state.preferences={limit:'1'};assert.equal(rows()[0].rank,0);
 prefs[rows()[0].id]=String(c.today+1);assert.equal(rows()[0].cat,2);
 prefs.w2='0';assert.equal(rows().length,0);c.today++;assert.equal(rows()[0].cat,0);
});
test('profiles remain scoped to individual farm snapshots',()=>{
 const c=sample(),d=sample();c.state.preferences={safe:'0'};c.state.holds=[];
 assert.equal(stockroom.ledger(d).entries.get('(O)388').available,275);assert.notEqual(d.state.preferences.safe,'0');
});
test('owl routes questions in Portuguese and English',()=>{
 const c=sample();
 for(const [q,i] of [['Quero ganhar 50.000g nesta estação',10],['O que vender?',1],['Am I ready for Skull Cavern?',4],['prepare for winter',6],['Barris ou jarras?',7],['Presente para Abigail',2]])assert.equal(advisor.intent(c,q)[0],i);
});
test('large farm with 100000 stacks and 200 reservations conserves stock',()=>{
 const c=sample();c.goals.stock={'(O)388':Array.from({length:100000},(_,i)=>[2,i%2,2])};
 c.state.holds=Array.from({length:200},()=>({key:'(O)388',quality:1,qty:50}));
 const e=stockroom.ledger(c).entries.get('(O)388');
 assert.deepEqual([e.total,e.reserved,e.available],[200000,10000,190000]);
});
test('meal projects reserve only the outstanding batches',()=>{
 const c=sample();c.goals.planning.recipes['cook|demo']=[{key:'(O)388',items:['(O)388'],count:3}];
 c.state.tasks.push({kind:'cook',key:'demo',goal:5,value:2});
 assert.equal(stockroom.ledger(c).entries.get('(O)388').available,266);
});
test('shipping and projected sales stay out of recorded income',()=>{
 const c=sample(),v=farmOps.finance(c);
 assert.equal(v.bin,500);assert.equal(v.income,0);assert.equal(v.net,-200);
});
