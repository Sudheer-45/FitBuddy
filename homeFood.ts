import foods from './foods.json'
import type {Book,Entry} from './data'
export const macros=['protein','carbs','fat'] as const
export type Macro=typeof macros[number]
export type Targets=Record<Macro,number>
export const round=(n:number)=>Math.round(n*10)/10
export const slots=['Breakfast','Lunchbox','Dinner','Snack']
export const produce={
 Fruits:foods.filter(f=>f.group==='Fruits').map(f=>f.name),
 Vegetables:foods.filter(f=>f.group==='Vegetables').map(f=>f.name)
}
export type Group=keyof typeof produce
export const catalogue=new Map(foods.map(f=>[f.name,f]))
export function components(e:Entry){
 if(e.foods)return e.foods
 // Older catalogue entries used a serving suffix or names joined by plus signs.
 if(!e.nutrients)return []
 return e.label.split(' · ').slice(1).join(' · ').split(' + ').map(s=>s.split(' × ')[0])
}
export function macroValues(fn:(key:Macro)=>number):Targets{
 return {protein:round(fn('protein')),carbs:round(fn('carbs')),fat:round(fn('fat'))}
}
export function daily(b:Book,date:string){
 const eaten=b.entries.filter(e=>e.day===date&&e.kind==='Meal')
 const planned=(b.plans||[]).filter(e=>e.day===date)
 const all=eaten.concat(planned)
 const totals=(rows:Entry[])=>macroValues(k=>rows.reduce((s,e)=>s+(e.nutrients?.[k]??0),0))
 const target=b.targets??{protein:Math.max(1,Math.round(b.goal*.2/4)),carbs:Math.max(1,Math.round(b.goal*.5/4)),fat:Math.max(1,Math.round(b.goal*.3/9))}
 return {eaten,planned,target,logged:totals(eaten),used:totals(all),unknown:all.filter(e=>!e.nutrients).length,
 left:b.goal-all.reduce((s,e)=>s+e.value,0),dinner:all.find(e=>e.label.startsWith('Dinner · '))}
}
export function combination(date:string,slot:string,names:string[]):Entry{
 const items=names.map(name=>catalogue.get(name)!)
 return {day:date,kind:'Meal',foods:names,label:slot+' · '+names.join(' + '),
 value:items.reduce((n,f)=>n+f.kcal,0),nutrients:macroValues(k=>items.reduce((s,f)=>s+f[k],0))}
}
const menus:Record<string,string[][]>={
 Breakfast:[['Idli','Idli','Sambar','Coconut chutney'],['Pesarattu','Peanut chutney'],['Upma','Boiled egg'],['Poha','Banana']],
 Lunchbox:[['Rice','Tomato dal','Bhindi fry'],['Rice','Potato fry'],['Chapati','Chapati','Chana curry','Curd'],['Lemon rice','Curd'],['Rice','Chicken curry']],
 Snack:[['Banana','Milk'],['Guava','Roasted chana'],['Apple'],['Boiled egg','Papaya'],['Banana']]
}
export const vegetables=['Bhindi fry','Cucumber','Carrot','Bell pepper','Broccoli','Cauliflower']
export function dinnerIdeas(b:Book,date:string,veg:boolean,chosen=''){
 const {target,used,left,unknown,eaten}=daily(b,date)
 const aim=Math.min(left,b.goal*.30)
 const seen=eaten.flatMap(components)
 const ideas:{entry:Entry,score:number}[]=[]
 const bases=['Dal','Tomato dal','Chana curry','Rajma','Paneer curry','Chicken curry','Fish curry','Boiled egg']
 for(const main of bases){
  if(veg&&!catalogue.get(main)!.veg)continue
  for(const vegetable of chosen?[chosen]:vegetables)
  for(const side of [[],['Curd'],['Chapati'],['Rice'],['Chapati','Curd'],['Curd','Roasted peanuts'],['Chapati','Chapati']]){
   const names=[main,vegetable,...side]
   if(main==='Boiled egg')names.unshift('Boiled egg')
   const entry=combination(date,'Dinner',names)
   if(entry.value>left)continue
   // Compare the shape of the remaining macros, without forcing a full day's gap into dinner.
   const gap=macroValues(k=>Math.max(0,target[k]-used[k]))
   const energy=gap.protein*4+gap.carbs*4+gap.fat*9
   let score=Math.abs(entry.value-aim)/Math.max(1,aim)
   if(energy&&!unknown)for(const k of macros){
    const expected=gap[k]*Math.min(1,aim/energy)
    score+=Math.abs(entry.nutrients![k]-expected)*(k==='fat'?9:4)/Math.max(1,aim)
    if(!gap[k])score+=entry.nutrients![k]*(k==='fat'?9:4)/Math.max(1,aim)
   }
   score+=names.filter(name=>seen.includes(name)).length*.09
   ideas.push({entry,score})
  }
 }
 const unique=new Set<string>()
 return ideas.sort((a,b)=>a.score-b.score).filter(({entry})=>{
  const main=entry.foods![0]
  if(unique.has(main))return false
  unique.add(main);return true
 }).slice(0,4).map(i=>i.entry)
}
export function suggestions(b:Book,date:string,slot:string,veg:boolean){
 if(slot==='Dinner')return dinnerIdeas(b,date,veg)
 const left=daily(b,date).left
 const aim=Math.min(left,b.goal*[.25,.35,.3,.1][slots.indexOf(slot)])
 return menus[slot].filter(names=>!veg||names.every(n=>catalogue.get(n)!.veg))
 .map(names=>combination(date,slot,names)).filter(e=>e.value<=left)
 .sort((a,b)=>Math.abs(a.value-aim)-Math.abs(b.value-aim))
}

