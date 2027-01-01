const assert=require('node:assert/strict');
const test=require('node:test');
global.window=global;
global.document={documentElement:{lang:process.env.CODEX_TEST_LANG||'pt'}};
for(const file of ['planner','projects','agriculture','overview'])require('../src/Panel/'+file);
const context=()=>({...structuredClone(require('./diary-test.json')),today:24,day:25,season:'spring',goals:structuredClone(require('./crops.json'))});
const crop=id=>context().goals.planting.find(p=>p.seed==='(O)'+id);
const calc=(day,id,settings={})=>agriculture.calculate({...context(),today:day},crop(id),{quantity:1,offset:0,...settings});
test('last day included and next valid year',()=>{
 const last=calc(43,479);
 assert.deepEqual([last.first,last.deadline,last.loss],[55,43,false]);
 assert.equal(calc(44,479).next,140);
 assert.equal(calc(111,472).next,112);
 assert.equal(calc(111,472,{offset:1}).first,116);
});
test('multiple seasons and regrowth',()=>{
 const r=calc(55,487);
 assert.deepEqual([r.first,r.end,r.cycles,r.last,r.deadline],[69,83,4,81,69]);
 assert.equal(calc(70,487).loss,true);
 assert.equal(calc(0,745).cycles,5);
 assert.equal(calc(0,499).first,28);
});
test('protected crops and all-season plants',()=>{
 const p=calc(101,479,{sheltered:true});
 assert.equal(p.loss,false);assert.equal(p.deadline,null);
 assert.equal(p.first,113);
 assert.equal(agriculture.forecast(110,3,4,15,false).cycles,7);
 assert.equal(agriculture.forecast(110,3,4,9,false).end,139);
});
test('irrigation and boosts apply only to first growth',()=>{
 assert.equal(agriculture.growth(crop(273),0,false,true),6);
 assert.equal(agriculture.growth(crop(479),.25,false,true),9);
 assert.equal(agriculture.growth(crop(479),.25,true),7);
 assert.equal(agriculture.growth(crop(472),.33,true),2);
 assert.equal(calc(0,745,{speed:.25}).first,6);
 assert.equal(calc(0,745,{speed:.25}).last,26);
});
test('budget counts only missing seeds',()=>{
 const r=calc(0,745,{quantity:20,price:100});
 assert.deepEqual([r.stock,r.buy,r.cost],[3,17,1700]);
 assert.equal(calc(0,745,{quantity:2}).cost,0);
 assert.equal(calc(0,745,{quantity:5}).cost,null);
});
test('urgent dry plot, protected regrowth, imminent loss and ready harvest',()=>{
 const c=context(),copy=structuredClone(c);
 const b=agriculture.summary(c);
 assert.equal(b.urgent[0].count,2);assert.equal(b.lost[0].count,2);
 assert.equal(b.rows.find(x=>x.sheltered).cycles,7);
 assert.equal(b.next[0].left,2);
 assert.equal(b.rows.find(x=>x.risk==='ready').first,c.today);
 assert.deepEqual(c,copy);
});
test('overview warns through the end of season and drops harvested plants',()=>{
 const c=context();c.today=27;c.day=28;
 const board=overview.build(c);
 assert.equal(board.alerts.filter(x=>x.action==='agriculture').length,2);
 c.goals.plots=[];
 assert.ok(!overview.build(c).alerts.some(x=>x.action==='agriculture'));
});
test('season windows agree with exhaustive date walk',()=>{
 for(let d=0;d<112;d++)for(let mask=1;mask<15;mask++){
  let end=d-1;
  while(mask&(1<<(Math.floor((end+1)/28)%4)))end++;
  const w=agriculture.forecast(d,10,4,mask,false);
  assert.equal(w.end,end);
  assert.equal(w.loss,d+10>end);
  let n=0;for(let i=d+10;i<=end;i+=4)n++;
  assert.equal(w.cycles,n);
 }
});
test('last planting day only with available seeds and correct profession',()=>{
 const c=context();c.today=19;c.day=20;
 const alert=()=>overview.build(c).alerts.find(x=>x.action?.calculator);
 assert.equal(alert().action.calculator,'(O)745');
 c.goals.agriculturist=true;assert.equal(alert(),undefined);
 c.today++;c.day++;assert.ok(alert());
 c.goals.stock={};assert.equal(alert(),undefined);
});
test('a crop that cannot mature no longer satisfies the bundle planner',()=>{
 const c=context(),sample=structuredClone(require('./projects.json'));
 Object.assign(c.goals,{...sample.goals,plots:c.goals.plots,planting:c.goals.planting,greenhouse:false,crops:{'(O)400':2},stock:{}});
 c.bundles=[{key:'1',name:'Test',area:1,goal:1,value:0,choices:[{index:0,id:'(O)400',count:1,name:'Morango'}]}];
 assert.equal(projects.build(c,'center').rows[0].day,112);
});
