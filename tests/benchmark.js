/* Treeline ballistics benchmark.
   Checks the solver in js/core.js against ammo makers' published tables (tests/benchmark.json).
   Run on a computer with Node installed:   node tests/benchmark.js
   It fails (exit code 1) if any G1 result drifts past the limits below. */
const fs=require('fs'), path=require('path'); global.DEG=Math.PI/180;
const src=fs.readFileSync(path.join(__dirname,'..','js','core.js'),'utf8');
const Ballistics=new Function('DEG', src.slice(src.indexOf('const Ballistics'))+'\nreturn Ballistics;')(DEG);
const LIMIT={vel:5, drop:0.6, wind:0.4};   // fps, inches, inches (out to 500 yd)
const air={tempF:59, altFt:0, pressIn:29.53, rh:78, inclineDeg:0, extras:false};   // Army Standard Metro, as the makers use
let worst={vel:0,drop:0,wind:0}, fail=false;
for (const b of JSON.parse(fs.readFileSync(path.join(__dirname,'benchmark.json'),'utf8'))){
  const load={mv:b.mv, bc:b.g1, model:'G1', grains:b.gr}, rifle=z=>({sightIn:1.5, zeroYd:z, clickUnit:'MOA', clickValue:.25});
  const yd=[50,100,200,300,400,500], t100=Ballistics.table(rifle(100),load,{...air,windMph:10,windClock:3},yd), t200=Ballistics.table(rifle(200),load,{...air,windMph:0},yd);
  const at=(t,y)=>t.find(x=>x.yd===y), e={vel:0,drop:0,wind:0};
  [100,200,300,400,500].forEach((y,k)=>{ e.vel=Math.max(e.vel,Math.abs(at(t100,y).v-b.vel[k])); if (b.wind) e.wind=Math.max(e.wind,Math.abs(Math.abs(at(t100,y).driftIn)-b.wind[k])); });
  for (const [z,t] of [['z100',t100],['z200',t200]]) for (const [y,v] of Object.entries(b[z]||{})) e.drop=Math.max(e.drop,Math.abs(at(t,+y).dropIn-v));
  const bad=e.vel>LIMIT.vel||e.drop>LIMIT.drop||e.wind>LIMIT.wind; fail=fail||bad;
  for (const k in worst) worst[k]=Math.max(worst[k],e[k]);
  console.log(`${bad?'FAIL':'ok  '}  ${b.name.padEnd(36)} velocity ±${e.vel.toFixed(1)} fps  drop ±${e.drop.toFixed(2)}"  wind ±${e.wind.toFixed(2)}"`);
}
console.log(`\nWorst: velocity ±${worst.vel.toFixed(1)} fps, drop ±${worst.drop.toFixed(2)}", wind ±${worst.wind.toFixed(2)}"  (limits ${LIMIT.vel} fps, ${LIMIT.drop}", ${LIMIT.wind}")`);
process.exit(fail?1:0);
