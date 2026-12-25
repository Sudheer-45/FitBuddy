import type {Book} from './data'
import {components,produce} from './homeFood'
import {offset} from './sleep'

export type Badge={name:string,rule:string,category:string,goal:number,value:number,earned?:string}
function streak(dates:string[],today:string){
 let last='',run=0,best=0
 const first=new Map<number,string>()
 for(const d of dates){
  run=last&&offset(last,1)===d?run+1:1
  if(run>best){best=run;first.set(run,d)}
  last=d
 }
 return {current:last>=offset(today,-1)?run:0,best,first}
}
export function milestones(book:Book,today:string){
 const activity=new Set<string>(), meals=new Set<string>(),fruit=new Set<string>(),veg=new Set<string>()
 const water=new Map<string,number>(),logged=new Set<string>()
 for(const e of book.entries){
  if(e.day>today)continue
  logged.add(e.day)
  if(e.kind==='Activity')activity.add(e.day)
  if(e.kind==='Water')water.set(e.day,(water.get(e.day)||0)+e.value)
  if(e.kind==='Meal'){
   meals.add(e.day)
   if(e.customFruit)fruit.add(e.day)
   for(const f of components(e)){
    if(produce.Fruits.includes(f))fruit.add(e.day)
    if(produce.Vegetables.includes(f))veg.add(e.day)
   }
  }
 }
 const nights=Object.keys(book.sleep||{}).filter(d=>d<=today).sort()
 nights.forEach(d=>logged.add(d))
 const workouts:string[]=[]
 let chain=0,best=0
 const workoutFirst=new Map<number,string>()
 for(const monday of Object.keys(book.training||{}).sort()){
  book.training![monday].days.forEach((s,i)=>{
   const d=offset(monday,i)
   if(!s.items.length||d>today)return
   if(!s.done){
    if(d<today)chain=0
    return
   }
   logged.add(d);workouts.push(d);chain++
   if(chain>best){best=chain;workoutFirst.set(chain,d)}
  })
 }
 const days=Array.from(logged).sort()
 const run=streak(days,today),sleep=streak(nights,today)
 const hydrated=Array.from(water).filter(([,n])=>n>=book.water).map(([d])=>d).sort()
 const produceDays=Array.from(fruit).filter(d=>veg.has(d)).sort()
 const badges:Badge[]=[]
 function award(category:string,name:string,rule:string,goal:number,dates:string[]){
  badges.push({category,name,rule,goal,value:dates.length,earned:dates[goal-1]})
 }
 for(const [i,n] of [1,3,7,30].entries()){
  const name=['First entry','Three in a row','Full week','Thirty days'][i]
  badges.push({category:'Consistency',name,rule:n===1?'Log your first day.':'Log '+n+' consecutive days.',goal:n,
   value:run.best>=n?n:run.current,earned:run.first.get(n)})
 }
 award('Nutrition','Meal diary','Record meals on 5 different days.',5,Array.from(meals).sort())
 award('Nutrition','Colourful plate','Log a catalogue fruit and vegetable on the same day.',1,produceDays)
 award('Nutrition','Produce regular','Log both fruit and vegetables on 7 days.',7,produceDays)
 award('Hydration','Water goal','Reach your daily water goal once.',1,hydrated)
 award('Hydration','Seven water goals','Reach your water goal on 7 days.',7,hydrated)
 award('Movement','Active days','Log activity minutes on 5 days.',5,Array.from(activity).sort())
 award('Movement','First workout','Complete a scheduled workout.',1,workouts)
 award('Movement','Ten workouts','Complete 10 scheduled workouts.',10,workouts)
 badges.push({category:'Movement',name:'On schedule',rule:'Complete 3 scheduled workouts in a row.',goal:3,value:best>=3?3:chain,earned:workoutFirst.get(3)})
 award('Sleep','Sleep diary','Confirm 3 main sleep records.',3,nights)
 badges.push({category:'Sleep',name:'Seven nights',rule:'Log main sleep on 7 consecutive wake-up dates.',goal:7,value:sleep.best>=7?7:sleep.current,earned:sleep.first.get(7)})
 const earned=badges.filter(b=>b.earned).sort((a,b)=>b.earned!.localeCompare(a.earned!))
 const next=badges.filter(b=>!b.earned).sort((a,b)=>b.value/b.goal-a.value/a.goal||a.goal-a.value-(b.goal-b.value))[0]
 return {logged,run,sleep,chain,best,badges,earned,next}
}

