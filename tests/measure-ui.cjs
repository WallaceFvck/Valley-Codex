// Run with node tests/measure-ui.cjs [folder containing the Panel scripts].
const path=require('node:path'), {performance}=require('node:perf_hooks');
global.window=global;global.document={documentElement:{lang:'pt'}};
for(const module of ['planner','projects','farmPlans','stockroom','agriculture','operations','overview','advisor'])
 require(path.resolve(process.argv[2]||'src/Panel',module+'.js'));
const c=structuredClone(require('./assistant.json'));
const parts=c.goals.planning.recipes['craft|Chest'];
for(let i=0;i<500;i++)c.goals.stock['(O)extra'+i]=Array.from({length:20},(_,j)=>[10,j%2,j+2]);
const book=stockroom.ledger(c);
function measure(name,fn,n){
 for(let i=0;i<10;i++)fn();
 const samples=[];
 for(let i=0;i<9;i++){
  const start=performance.now();
  for(let j=0;j<n;j++)fn();
  samples.push((performance.now()-start)/n);
 }
 console.log(name,samples.sort((a,b)=>a-b)[4].toFixed(4),'ms');
}
measure('overview',()=>overview.build(c),10);
measure('40 crafting limits',()=>{
 for(let i=0;i<40;i++)if(advisor.maximum(parts,book)!==5)throw new Error('invalid quantity');
},3);
