import moves from './exercises.json'
export const goals=['General fitness','Strength','Muscle gain','Weight loss']
export const levels=['Beginner','Intermediate','Advanced']
export const tools=['None','Dumbbells','Machines','Dumbbells + machines']
export const minutes=[10,20,30,45,60]
export const presets=[[0,3],[0,2,4],[0,1,3,4],[0,1,2,3,4],[0,1,2,3,4,5]]
export const names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
export const defaults={goal:goals[0],level:levels[0],location:'Home',equipment:'None',time:30,frequency:3}
export type Profile=typeof defaults
export type Item={id:string,sets:number,reps:number,rest:number}
export type Session={title:string,items:Item[],done:boolean}
export type Week={profile:Profile,days:Session[],seed:number}
export type Training=Record<string,Week>
type Move=typeof moves[number]
export const lookup=new Map(moves.map(m=>[m.id,m]))
export const holds=new Set(['forearm-plank','side-plank','bear-hover','wall-sit'])
export function allowed(p:Profile){
 return moves.filter(m=>levels.indexOf(m.level)<=levels.indexOf(p.level)&&
 (m.equipment==='None'||(m.equipment==='Dumbbells'&&p.equipment.includes('Dumbbells'))||
 (m.place==='Gym'&&p.location==='Gym'&&p.equipment.toLowerCase().includes('machines'))))
}
export function prescription(id:string,p:Profile):Item{
 const goal=goals.indexOf(p.goal)
 return {id,sets:1,reps:holds.has(id)?[10,15,20][levels.indexOf(p.level)]:[10,8,10,12][goal],rest:[60,120,90,60][goal]}
}
export const perSide=(id:string)=>lookup.get(id)?.english[2].includes('other side')
export function duration(items:Item[]){
 if(!items.length)return 0
 const seconds=items.reduce((sum,i)=>sum+i.sets*(i.reps*(holds.has(i.id)?1:4)*(perSide(i.id)?2:1)+i.rest),0)
 return Math.ceil((seconds-items[items.length-1].rest+120)/60)
}
export function generate(p:Profile,seed=0,blank=false):Week{
 const pool=allowed(p)
 const upper=['Chest','Back','Shoulders','Arms']
 const lower=['Legs','Glutes','Core','Calves']
 const full=['Legs','Chest','Back','Glutes','Core','Shoulders','Calves','Arms']
 const days=names.map((_,index)=>{
  const turn=presets[p.frequency-2].indexOf(index)
  if(turn<0||blank)return {title:'Rest',items:[],done:false}
  const groups=p.frequency<=3?full:turn%2?upper:lower
  const items:Item[]=[]
  const round=seed+Math.floor(turn/(p.frequency<=3?1:2))
  for(const group of groups){
   const candidates=pool.filter(m=>m.muscle===group).sort((a,b)=>score(b)-score(a))
   function score(m:Move){return (m.equipment==='None'?0:4)+levels.indexOf(m.level)}
   if(!candidates.length)continue
   const item=prescription(candidates[round%candidates.length].id,p)
   if(duration([...items,item])<=p.time)items.push(item)
  }
  const limit=p.level==='Beginner'?2:3
  for(let n=2;n<=limit;n++)for(const item of items){
   if(item.sets!==n-1)continue
   item.sets++
   if(duration(items)>p.time)item.sets--
  }
  return {title:groups===full?'Full body':groups===upper?'Upper body':'Lower body & core',items,done:false}
 })
 return {profile:p,seed,days}
}
const int=(v:number,min:number,max:number)=>Number.isInteger(v)&&v>=min&&v<=max
export function validTraining(data:Training){
 if(!data||typeof data!=='object'||Array.isArray(data))return false
 return Object.entries(data).every(([date,w])=>{
 const d=new Date(date)
 const p=w?.profile
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||d.getUTCDay()!==1||!d.toISOString().startsWith(date)||!p||
 !goals.includes(p.goal)||!levels.includes(p.level)||!['Home','Gym'].includes(p.location)||!tools.includes(p.equipment)||
 (p.location==='Home'&&tools.indexOf(p.equipment)>1)||!minutes.includes(p.time)||!int(p.frequency,2,6)||
 !int(w.seed,0,1e9)||!Array.isArray(w.days)||w.days.length!==7)return false
 const pool=allowed(p)
 return w.days.every(s=>s&&typeof s.title==='string'&&s.title.length<=60&&typeof s.done==='boolean'&&
 Array.isArray(s.items)&&(!s.done||s.items.length>0)&&s.items.length<=moves.length&&
 s.items.every(i=>i&&pool.some(m=>m.id===i.id)&&int(i.sets,1,10)&&int(i.reps,1,120)&&int(i.rest,0,600))&&
 new Set(s.items.map(i=>i.id)).size===s.items.length)
 })
}

