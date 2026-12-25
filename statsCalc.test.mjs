import {build} from 'esbuild'
import assert from 'node:assert/strict'
await build({entryPoints:['DailyStats.tsx'],bundle:true,platform:'node',format:'esm',packages:'external',outfile:'work/stats.mjs',jsx:'automatic'})
const {summary}=await import('./work/stats.mjs')
const day='2026-12-23',mon='2026-12-21'
const book={entries:[['Weight',71,mon],['Weight',69,mon],['Weight',70],['Water',1250],['Water',500],['Meal',500],['Meal',300],['Activity',25],['Water',500,'2026-12-20']].map(([kind,value,date])=>({kind,value,day:date||day})),sleep:{[day]:{bed:'23:00',wake:'07:00',awake:10}},naps:[{date:day,bed:'12:00',wake:'12:30',awake:0}],bathroom:{[mon]:{bowel:1,urine:4}}}
let w=summary(book,day,day,true)
assert.deepEqual(w.totals.map(t=>t[1]),['1.75 L','2','8h 20m','25 min','0','70 kg','1','4'])
assert.equal(w.mean,69.5)
assert.equal(w.delta,1)
assert.equal(summary(book,day,day,false).totals.at(-1)[1],'0')
console.log('PASS daily and weekly calculations')
