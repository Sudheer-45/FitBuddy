import type {Book} from './data'
import {period,labels,format} from './metrics'
import {offset,pretty} from './sleep'

export type Frequency='Weekly'|'Monthly'
export function calendar(today:string,mode:Frequency,back:number){
 const weekly=mode==='Weekly'
 const first=new Date(today)
 function startAt(n:number){
  if(weekly)return offset(today,-(first.getUTCDay()+6)%7-7*n)
  return new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()-n,1)).toISOString().slice(0,10)
 }
 const start=startAt(back),last=offset(startAt(back-1),-1)
 const end=last<today?last:today
 const count=(Date.parse(end)-Date.parse(start))/86400000+1
 const previousStart=startAt(back+1)
 const previousSize=(Date.parse(start)-Date.parse(previousStart))/86400000
 const previousCount=end===last?previousSize:Math.min(count,previousSize)
 return {start,end,count,previousStart,previousEnd:offset(previousStart,previousCount-1),previousCount,partial:end<last}
}
const date=(d:string)=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const show=(s:string,e:string)=>s===e?date(s):date(s)+' - '+date(e)
export function makeReport(book:Book,today:string,mode:Frequency,back:number){
 const dates=calendar(today,mode,back)
 const {start,end,count,previousStart,previousEnd,previousCount}=dates
 const current=period(book,end,count),prior=period(book,previousEnd,previousCount)
 const rows=labels.map((key,i)=>{
  const a=current.stats(key),b=prior.stats(key)
  return {title:['Calories / day','Water / day','Latest weight','Activity total','Sleep / night'][i],
   value:format(key,a.headline),previous:format(key,b.headline),coverage:a.count+'/'+count,oldCoverage:b.count+'/'+previousCount}
 })
 rows.push({title:'Workouts done',value:current.scheduled?current.done+' of '+current.scheduled:'—',
  previous:prior.scheduled?prior.done+' of '+prior.scheduled:'—',coverage:'',oldCoverage:''})
 const {days,stats}=current
 const recorded=days.filter(d=>d.entries.length||d.night||d.session?.done)
 const water=stats('Hydration'),sleep=stats('Sleep'),weight=stats('Weight'),active=stats('Activity')
 const achievements:string[]=[],insights:string[]=[]
 let streak=0,best=0
 for(const d of days){
  streak=recorded.includes(d)?streak+1:0
  best=Math.max(streak,best)
 }
 if(best)achievements.push('Longest logging streak in this period: '+best+(best===1?' day.':' days.'))
 if(water.count)achievements.push('Water goal ('+format('Hydration',book.water)+'): '+water.values.filter(v=>v>=book.water).length+' of '+water.count+' logged days.')
 if(sleep.count&&book.sleepGoal)achievements.push('Sleep goal ('+pretty(book.sleepGoal)+'): '+sleep.values.filter(v=>v>=book.sleepGoal!).length+' of '+sleep.count+' logged nights.')
 if(current.scheduled)achievements.push('Completed '+current.done+' of '+current.scheduled+' workouts scheduled in this period.')
 if(!achievements.length)achievements.push('No confirmed activity, meals, sleep or measurements yet.')
 if(active.count){
  const most=days.reduce((a,b)=>(b.Activity||0)>(a.Activity||0)?b:a)
  insights.push('Most active day: '+date(most.date)+' with '+format('Activity',most.Activity)+' logged.')
 }
 if(weight.count>1){
  const change=Math.round((weight.values.at(-1)!-weight.values[0])*10)/10
  insights.push('First to last weight reading: '+(change>0?'+':'')+change+' kg across '+weight.count+' recorded days.')
 }
 const ratings=days.flatMap(d=>d.night?.quality?[d.night.quality]:[])
 if(ratings.length)insights.push('Average sleep quality: '+(ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1)+' / 5 from '+ratings.length+' ratings.')
 const calories=stats('Nutrition').average
 if(calories!==null)insights.push('Logged intake averaged '+format('Nutrition',calories)+' against your current '+format('Nutrition',book.goal)+' goal.')
 if(current.known<current.meals)insights.push('Choose catalogue foods for more complete protein, carbohydrate and fat totals.')
 if(!insights.length&&water.count)insights.push('Highest recorded water intake: '+format('Hydration',Math.max(...water.values))+'.')
 if(!insights.length)insights.push(recorded.length?'Keep logging to compare changes over time.':'Log a meal, drink, activity, weight or night of sleep to start your report.')
 const macros=current.known?current.macros.map(m=>m.name+' '+Math.round(m.grams*10)/10+' g').join('   /   '):'No meals with nutrient estimates.'
 const notes=['Averages exclude missing days. Coverage shows logged days out of calendar days.',
 'Goals use current settings. Sleep excludes naps. Activity uses logged minutes.',
 'Workouts follow scheduled dates. Planned meals are excluded.']
 return {mode,dates,range:show(start,end),previous:show(previousStart,previousEnd),rows,achievements,insights,macros,
  nutrients:'Nutrient totals from '+current.known+' of '+current.meals+' logged meals',notes,recorded:recorded.length}
}
export type FitnessReport=ReturnType<typeof makeReport>

