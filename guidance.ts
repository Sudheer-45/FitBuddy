import type {Book} from './data'
import {period,format} from './metrics'
import {offset,pretty} from './sleep'
import {duration} from './training'

export const topics=['Today','Water','Meals','Workout','Recovery','Weight','Last 7 days'] as const
export type Topic=typeof topics[number]
export type Destination='Water'|'Meal'|'Plan'|'Weight'|'Activity'|'Planner'|'Sleep'|'Progress'|'Dashboard'
export type Cue={title:string,detail:string,action:string,target:Destination}
export function topicFor(question:string):Topic|null{
 const q=question.trim().toLowerCase()
 if(/week|7 days|progress|trend|వారం/.test(q))return 'Last 7 days'
 if(/water|hydrat|drink|నీరు|నీళ్లు/.test(q))return 'Water'
 if(/sleep|nap\b|rested|recovery|నిద్ర/.test(q))return 'Recovery'
 if(/meal|calor|kcal|food|protein|carb|macro|breakfast|lunch|dinner|snack|eat|ఆహారం|భోజనం/.test(q))return 'Meals'
 if(/workout|work out|exercise|train|activity|walk|gym|వ్యాయామం/.test(q))return 'Workout'
 if(/weight|weigh|బరువు/.test(q))return 'Weight'
 if(/today|next|summary|overview|ఈరోజు/.test(q))return 'Today'
 return null
}
export function guide(b:Book,today:string){
 const recent=period(b,today,7)
 const d=recent.days[6]
 const water=d.Hydration??0,cal=d.Nutrition??0
 const planned=b.plans?.filter(e=>e.day===today)||[]
 const reserved=planned.reduce((s,e)=>s+e.value,0)
 const meals=d.entries.filter(e=>e.kind==='Meal')
 const known=meals.filter(e=>e.nutrients)
 const protein=known.reduce((n,e)=>n+e.nutrients!.protein,0)
 const monday=offset(today,-((new Date(today).getUTCDay()+6)%7))
 const week=b.training?.[monday]
 const weights=recent.stats('Weight').values
 const goal=(n:number)=>Math.round(n*10)/10
 const cue=(title:string,detail:string,action:string,target:Destination):Cue=>({title,detail,action,target})
 const hydration=cue(water>=b.water?'Water goal reached':water?'Update your water log':'Log your first drink',
  format('Hydration',water)+' logged out of '+format('Hydration',b.water)+'. '+(water<b.water?format('Hydration',b.water-water)+' below your goal. Record drinks you already had.':'Your logged drinks cover your goal.'),
  'Record water','Water')
 const food=cue(planned.length?'Review your planned meals':!meals.length?'Log your first meal':cal>=b.goal?'Review today’s meals':'Plan your next meal',
  format('Nutrition',cal)+' logged against '+format('Nutrition',b.goal)+'. '+
  (planned.length?format('Nutrition',reserved)+' still planned, including '+planned[0].label+'. ':'')+
  (cal+reserved<=b.goal?format('Nutrition',b.goal-cal-reserved)+' unallocated. ':format('Nutrition',cal+reserved-b.goal)+' above goal including plans. ')+
  (known.length?goal(protein)+' g protein recorded from '+known.length+' of '+meals.length+' meals.':meals.length?'Choose a catalogue item for nutrient estimates.':''),
  planned.length||cal>=b.goal?'Review meals':meals.length?'Open meal planner':'Record a meal',planned.length||cal>=b.goal?'Dashboard':meals.length?'Plan':'Meal')
 if(meals.length&&!planned.length&&!meals.some(e=>e.label.startsWith('Dinner · '))){
  food.detail+=' Compare home dinner options using your logged nutrients.'
  food.target='Dashboard';food.action='Review dinner options'
 }
 const workout=d.session?cue(d.session.done?'Workout marked complete':'Preview today’s workout',
  d.session.title+' · '+d.session.items.length+' exercises · '+duration(d.session.items)+' min planned.','View workout','Planner'):
  week?cue('Rest day on your plan','No session scheduled today. You can still log any activity you did.','Record activity','Activity'):
  cue('Create a workout plan','Choose your available days, time and equipment for this week.','Open planner','Planner')
 workout.detail+=' '+format('Activity',d.Activity??0)+' of activity logged today.'
 const recovery=b.pendingSleep?cue(b.pendingSleep.end?'Confirm your sleep times':'Sleep timer running',
 b.pendingSleep.end?'Check the wake-up time before saving. Unconfirmed sleep stays out of your averages.':'Started at '+b.pendingSleep.start.replace('T',' ')+'. Tap I woke up when you’re awake.','Open sleep tracker','Sleep'):
 d.Sleep===null?cue('Add your latest sleep','No main sleep recorded for today. You can enter the times manually.','Open sleep tracker','Sleep'):
 cue('Review your sleep pattern',pretty(d.Sleep)+' estimated asleep.'+(b.sleepGoal?' Your goal is '+pretty(b.sleepGoal)+'.':'')+' Naps are counted separately.','View sleep trends','Sleep')
 const weight=cue('Weight check-in',weights.length?'Latest reading in the last seven days: '+format('Weight',weights.at(-1)!)+'. '+(weights.length>1?'Change since the first reading: '+format('Weight',goal(weights.at(-1)!-weights[0]))+'.':'A second day of readings will show the change.'):'No readings in the last seven days.',d.Weight===null?'Record weight':'View progress',d.Weight===null?'Weight':'Progress')
 const stats=recent.stats
 const summary=cue('Your last seven days',
 ['Hydration','Nutrition','Sleep'].map(k=>{
  const key=k as 'Hydration'|'Nutrition'|'Sleep'
  const result=stats(key)
  return key+': '+(result.count?format(key,result.average)+' average ('+result.count+'/7 days)':'no logs')
 }).join(' · ')+'. Activity: '+(stats('Activity').count?format('Activity',stats('Activity').headline)+' total':'no logs')+
 (recent.scheduled?'. Workouts completed: '+recent.done+' of '+recent.scheduled+'.':''),'Explore progress','Progress')
 const next=b.pendingSleep?recovery:planned.length?food:d.session&&!d.session.done?workout:!meals.length?food:!water?hydration:d.Sleep===null?recovery:water<b.water?hydration:!week?workout:summary
 return {'Today':next,Water:hydration,Meals:food,Workout:workout,Recovery:recovery,Weight:weight,'Last 7 days':summary}
}

