import {build} from 'esbuild'
import assert from 'node:assert/strict'
const result=await build({entryPoints:['training.ts'],bundle:true,write:false,format:'esm'})
const {generate,goals,levels,tools,minutes,duration,lookup,validTraining}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
let count=0
for(const goal of goals)for(const level of levels)for(const location of ['Home','Gym'])
for(const equipment of tools.slice(0,location==='Home'?2:4))for(const time of minutes)for(let frequency=2;frequency<=6;frequency++){
 const profile={goal,level,location,equipment,time,frequency}
 const week=generate(profile)
 assert(validTraining({'2026-12-21':week}))
 assert.equal(week.days.filter(d=>d.items.length).length,frequency)
 assert.notDeepEqual(week.days,generate(profile,1).days)
 for(const [index,session] of week.days.entries()){
  assert(duration(session.items)<=time)
  for(const item of session.items){
   const m=lookup.get(item.id)
   assert(levels.indexOf(m.level)<=levels.indexOf(level))
   if(m.equipment!=='None')assert(m.equipment==='Dumbbells'?equipment.includes('Dumbbells'):location==='Gym'&&equipment.toLowerCase().includes('machines'))
   assert(!week.days[(index+1)%7].items.some(next=>lookup.get(next.id).muscle===m.muscle))
  }
 }
 count++
}
assert(!validTraining({'2026-12-21':{days:[]}}))
console.log('PASS:',count,'profile combinations')
const bundle=await build({entryPoints:['session.ts'],bundle:true,write:false,format:'esm'})
const {begin,transition,clock,validLive}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const monday='2026-12-21'
const session={title:'Core',items:[{id:'side-plank',sets:2,reps:15,rest:30},{id:'calf-raise',sets:1,reps:10,rest:0}],done:false}
const start={entries:[],training:{[monday]:{days:[session]}},live:begin(monday,0,monday)}
const t=start.live.started
let book=start
function step(action,seconds){
 book=transition(book,action,t+seconds*1000)
 assert(validLive(book))
}
assert.equal(clock(book.live,session,t).left,30000)
step('pause',10)
assert.equal(clock(book.live,session,t+60000).left,20000)
step('resume',60)
step('complete',90)
assert.equal(book.live.total,30000)
assert.equal(book.live.phase,'rest')
step('next',150)
assert.equal(book.live.total,60000)
step('complete',180)
step('next',190)
step('complete',230)
assert.equal(book.live.total,140000)
assert.equal(book.live.phase,'summary')
assert.equal(book.entries[0].value,2)
step('complete',240)
assert.equal(book.entries.length,1)
book=start
for(let i=1;i<=3;i++)step('skip',i)
assert.equal(book.entries.length,0)
assert(!book.training[monday].days[0].done)
assert(!validLive({...book,live:{...book.live,cursor:99}}))
console.log('PASS: timed holds, pause exclusion, expired timers, full completion, repeat finish and all skipped')
const dashboard=await build({entryPoints:['metrics.ts'],bundle:true,write:false,format:'esm'})
const {period}=await import('data:text/javascript;base64,'+Buffer.from(dashboard.outputFiles[0].contents).toString('base64'))
const day='2025-12-31'
const report=period({
 entries:[{day,kind:'Meal',value:200,nutrients:{protein:8,fat:3,carbs:37}},
 {day,kind:'Meal',value:100},{day,kind:'Weight',value:73},{day,kind:'Weight',value:72},
 {day,kind:'Water',value:200},{day,kind:'Water',value:300},{day:'2025-12-01',kind:'Water',value:900}],
 plans:[{day,kind:'Meal',value:800}],naps:[{date:day,bed:'13:00',wake:'14:00',awake:0}],
 training:{'2025-12-29':{days:[null,null,{done:true,items:[{}]}]}}
},'2026-01-02',7)
assert.equal(report.start,'2025-12-27')
assert.equal(report.stats('Hydration').headline,500)
assert.equal(report.stats('Nutrition').headline,300)
assert.equal(report.stats('Weight').headline,72)
assert.equal(report.stats('Sleep').headline,null)
assert.equal(report.stats('Activity').headline,null)
assert.equal(report.done,1)
assert.equal(report.known,1)
assert.equal(report.macros[0].grams,8)
console.log('PASS: progress across years, missing days, repeated weights, food coverage and manual workout completion')
const reports=await build({entryPoints:['reports.ts'],bundle:true,write:false,format:'esm'})
const {calendar,makeReport}=await import('data:text/javascript;base64,'+Buffer.from(reports.outputFiles[0].contents).toString('base64'))
assert.equal(calendar('2024-03-01','Monthly',1).count,29)
assert.equal(calendar('2025-01-01','Weekly',0).start,'2024-12-30')
assert.equal(calendar('2025-03-30','Monthly',0).previousCount,28)
assert.equal(calendar('2025-02-28','Monthly',0).previousCount,31)
const sample=makeReport({goal:2000,water:2000,entries:[
 {day:'2024-12-23',kind:'Water',value:1200},
 {day:'2024-12-29',kind:'Water',value:9000},
 {day:'2024-12-30',kind:'Water',value:2000},
 {day:'2024-12-31',kind:'Water',value:2500}
]},'2025-01-01','Weekly',0)
assert.equal(sample.rows[1].value,'2,250 ml')
assert.equal(sample.rows[1].previous,'1,200 ml')
assert.equal(sample.recorded,2)
assert.match(sample.achievements[0],/2 days/)
console.log('PASS: calendar boundaries, partial comparisons and achievement streaks')
const coach=await build({entryPoints:['guidance.ts'],bundle:true,write:false,format:'esm'})
const {guide,topicFor}=await import('data:text/javascript;base64,'+Buffer.from(coach.outputFiles[0].contents).toString('base64'))
const profile={goal:2000,water:2000,entries:[],plans:[{day,kind:'Meal',value:400,label:'Rice'}]}
assert.equal(guide(profile,day).Today.target,'Dashboard')
assert.match(guide(profile,day).Meals.detail,/0 kcal logged.*400 kcal still planned/)
assert.equal(guide({...profile,pendingSleep:{start:day+'T00:00',end:day+'T07:00'}},day).Today.target,'Sleep')
assert.match(guide({...profile,training:{'2025-12-29':{days:[]}}},day).Workout.title,/Rest day/)
assert.equal(topicFor('నీరు'),'Water')
assert.equal(topicFor('sleep'),'Recovery')
console.log('PASS: coach priorities, planned meals, rest days and bilingual topic recognition')
const home=await build({entryPoints:['homeFood.ts'],bundle:true,write:false,format:'esm'})
const {daily,dinnerIdeas,combination}=await import('data:text/javascript;base64,'+Buffer.from(home.outputFiles[0].contents).toString('base64'))
const breakfast=combination(day,'Breakfast',['Idli','Idli','Idli'])
const lunch=combination(day,'Lunchbox',['Rice','Potato fry'])
const homeBook={goal:2000,entries:[breakfast,lunch],budget:1,prices:{Rice:100}}
const ideas=dinnerIdeas(homeBook,day,true)
assert.equal(daily(homeBook,day).logged.carbs,104)
assert(ideas.length&&ideas.every(e=>e.value<=1455&&!e.foods.includes('Rice')))
assert.equal(daily({...homeBook,plans:[ideas[0]]},day).logged.carbs,104)
assert.equal(daily({...homeBook,plans:[ideas[0]]},day).used.carbs,104+ideas[0].nutrients.carbs)
assert.equal(dinnerIdeas({...homeBook,goal:545},day,true).length,0)
assert.equal(daily({...homeBook,entries:[{day,kind:'Meal',label:'Custom',value:250}]},day).unknown,1)
assert(dinnerIdeas(homeBook,day,true,'Cucumber').every(e=>e.foods.includes('Cucumber')))
console.log('PASS: dinner portions, old pricing ignored, macro coverage and calorie limits')
const shopping=await build({entryPoints:['groceries.ts'],bundle:true,write:false,format:'esm'})
const {recipes,groceries,validShopping,removePlan}=await import('data:text/javascript;base64,'+Buffer.from(shopping.outputFiles[0].contents).toString('base64'))
const {catalogue}=await import('data:text/javascript;base64,'+Buffer.from(home.outputFiles[0].contents).toString('base64'))
for(const food of catalogue.values()){
 if(food.group==='Vegetables')assert(food.unit.endsWith(' raw')&&!/curry|fry/i.test(food.name))
 if(food.group)assert(food.te&&food.kcal>0&&food.veg)
}
const rice={day,kind:'Meal',label:'Lunchbox · Rice × 1.5 (1 cooked cup)',nutrients:{},value:308}
const basket={plans:[rice,{...rice,servings:2,foods:['Rice']},combination('2026-01-01','Lunchbox',['Rice','Dal']),{day,kind:'Meal',label:'Home special',value:200}],entries:[lunch]}
const list=groceries(basket,day,7)
assert.equal(list.lines.find(e=>e.name==='Rice').amount,'293 g')
assert.equal(list.unknown.length,1)
assert.equal(groceries(basket,day,1).lines[0].amount,'228 g')
assert.equal(groceries({...basket,shopping:{checked:{[day+'/Rice']:100},extras:[]}},day,1).checked(list.lines.find(e=>e.name==='Rice')),false)
assert(!validShopping({checked:{x:-1},extras:[]}))
const cleared=removePlan({entries:[],plans:[rice],shopping:{checked:{[day+'/Rice']:9750},extras:[]}},rice,true)
assert.deepEqual(cleared.shopping.checked,{})
assert.equal(cleared.entries.length,1)
console.log('PASS: all catalogue recipes, legacy portions, aggregated dry quantities and custom meal warning')
const awardBuild=await build({entryPoints:['milestones.ts'],bundle:true,write:false,format:'esm'})
const {milestones}=await import('data:text/javascript;base64,'+Buffer.from(awardBuild.outputFiles[0].contents).toString('base64'))
const diary={water:2000,entries:[
 {kind:'Water',day:'2025-12-30',value:1200},{kind:'Water',day:'2025-12-30',value:800},
 {kind:'Activity',day:'2025-12-31',value:20},{kind:'Meal',day:'2026-01-01',foods:['Apple','Carrot']},
 {kind:'Activity',day:'2026-01-04',value:10}
]}
const awards=milestones(diary,'2026-01-02')
assert.equal(awards.run.current,3)
assert.equal(awards.earned.find(a=>a.name==='Three in a row').earned,'2026-01-01')
assert.equal(awards.earned.filter(a=>a.category==='Hydration').length,1)
assert(awards.earned.some(a=>a.name==='Colourful plate'))
assert.equal(milestones(diary,'2026-01-03').run.current,0)
assert.equal(milestones(diary,'2026-01-04').run.best,3)
assert.equal(milestones({entries:[],plans:[lunch],pendingSleep:{},naps:[{}]},day).earned.length,0)
const train={done:true,items:[{}]},rest={done:false,items:[]},miss={done:false,items:[{}]}
const routineBook={entries:[],training:{'2025-12-29':{days:[train,rest,train,rest,train,rest,rest]},'2026-01-05':{days:[miss,rest,train]}}}
assert.equal(milestones(routineBook,'2026-01-05').chain,3)
assert.equal(milestones(routineBook,'2026-01-06').chain,0)
assert.equal(milestones(routineBook,'2026-01-07').chain,1)
assert.equal(milestones(routineBook,'2026-01-07').best,3)
const sleepDiary={entries:[],sleep:Object.fromEntries(['2024-02-28','2024-02-29','2024-03-01'].map(d=>[d,{}]))}
assert.equal(milestones(sleepDiary,'2024-03-02').sleep.current,3)
console.log('PASS: badges, duplicate dates, unfinished days, rest days, missed workouts, leap days and year boundaries')
const studyModule=await build({entryPoints:['studyPlan.ts'],bundle:true,write:false,format:'esm'})
const study=await import('data:text/javascript;base64,'+Buffer.from(studyModule.outputFiles[0].contents).toString('base64'))
const morning=+new Date('2030-01-02T10:00:00')
const routine={prefs:study.defaults,history:[],timer:study.timer('Focus',25,morning)}
assert(study.validStudy(routine))
assert.equal(study.finishFocus(routine,morning+1000),routine)
const savedBlock=study.finishFocus(routine,morning+25*60000)
assert.equal(study.finishFocus(savedBlock,morning+26*60000).history.length,1)
assert.equal(study.breakMinutes({...savedBlock,history:Array(4).fill(savedBlock.history[0])},'2030-01-02'),15)
assert.equal(study.agenda(savedBlock,+new Date('2030-01-02T21:35:00')).fit,2)
assert.equal(study.untilBed(study.defaults,+new Date('2030-01-02T23:40:00')),0)
assert.equal(study.untilBed({...study.defaults,bed:'01:00'},+new Date('2030-01-02T23:40:00')),80*60000)
assert(!study.validStudy({...routine,timer:{...routine.timer,phase:'bad'}}))
console.log('PASS: study block confirmation, long break, midnight, schedule fit and timer validation')
