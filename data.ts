import {validRoutine} from './routine'
import {validLive,type Live} from './session'
import {validStudy,type StudyData} from './studyPlan'
import {validShopping,type Shopping} from './groceries'
export type Entry={customFruit?:string,day:string,kind:string,label:string,value:number,foods?:string[],servings?:number,workout?:string,nutrients?:{protein:number,carbs:number,fat:number}}
import {validTraining,type Training} from './training'
import {validDiary,validStamp,type Diary,type Nap,type Pending} from './sleep'
export type Book={bathroom?:Record<string,{bowel:number,urine:number}>,routine?:import('./routine').Routine,version:1,name:string,goal:number,water:number,entries:Entry[],ai:boolean,veg?:boolean,plans?:Entry[],favourites?:string[],training?:Training,live?:Live,sleep?:Diary,pendingSleep?:Pending,naps?:Nap[],sleepGoal?:number,targets?:import('./homeFood').Targets,shopping?:Shopping,study?:StudyData}
export const empty:Book={version:1,name:'',goal:2000,water:2000,entries:[],ai:false}
export const units:Record<string,string>={Meal:'kcal',Water:'ml',Activity:'min',Weight:'kg'}
export function validate(b:Book){
 if(b?.bathroom!==undefined){
  const valid=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=999
  if(!b.bathroom||typeof b.bathroom!=='object'||Array.isArray(b.bathroom)||Object.entries(b.bathroom).some(([d,v])=>!/^\d{4}-\d\d-\d\d$/.test(d)||!new Date(d).toISOString().startsWith(d)||!valid(v?.bowel)||!valid(v?.urine)))throw Error('Invalid bathroom log')
 }
 if(b?.routine!==undefined&&!validRoutine(b.routine))throw Error('Invalid routine')
 if(b?.study!==undefined&&!validStudy(b.study))throw Error('Invalid study data')
 if(b?.shopping!==undefined&&!validShopping(b.shopping))throw Error('Invalid grocery list')
 if(b?.targets!==undefined&&(!b.targets||![b.targets.protein,b.targets.carbs,b.targets.fat].every(v=>Number.isFinite(v)&&v>0&&v<=5000)))throw Error('Invalid nutrient targets')
 if(b?.sleepGoal!==undefined&&(!Number.isInteger(b.sleepGoal)||b.sleepGoal<1||b.sleepGoal>1439))throw Error('Invalid sleep goal')
 const p=b?.pendingSleep
 if(p!==undefined&&(!p||!validStamp(p.start)||typeof p.nap!=='boolean'||(p.end!==undefined&&!validStamp(p.end))))throw Error('Invalid sleep timer')
 if(b?.naps!==undefined&&(!Array.isArray(b.naps)||!b.naps.every(n=>n&&typeof n.date==='string'&&validDiary({[n.date]:n}))))throw Error('Invalid naps')
 if(b?.sleep!==undefined&&!validDiary(b.sleep))throw Error('Invalid sleep records')
 if(b?.training!==undefined&&!validTraining(b.training))throw Error('Invalid training plan')
 if(b?.live!==undefined&&!validLive(b))throw Error('Invalid session')
 if(b?.favourites!==undefined&&(!Array.isArray(b.favourites)||!b.favourites.every(id=>typeof id==='string'&&/^[a-z0-9-]+$/.test(id))||new Set(b.favourites).size!==b.favourites.length))throw Error('Invalid favourites')
 const positive=(n:number)=>Number.isFinite(n)&&n>0&&n<=100000
 if(b?.version!==1||typeof b.name!=='string'||!b.name.trim()||typeof b.ai!=='boolean'||!positive(b.goal)||!positive(b.water)||!Array.isArray(b.entries)||(b.veg!==undefined&&typeof b.veg!=='boolean')||
 (b.plans!==undefined&&(!Array.isArray(b.plans)||!b.plans.every(e=>e?.kind==='Meal')))||
 ![...b.entries,...b.plans||[]].every(e=>(e?.nutrients===undefined||['protein','carbs','fat'].every(k=>Number.isFinite(e.nutrients?.[k as keyof typeof e.nutrients])&&e.nutrients[k as keyof typeof e.nutrients]>=0))&&e&&typeof e.label==='string'&&typeof e.kind==='string'&&Object.hasOwn(units,e.kind)&&positive(e.value)&&/^\d{4}-\d\d-\d\d$/.test(e.day)&&new Date(e.day).toISOString().startsWith(e.day)))throw Error('Invalid backup')
 if([...b.entries,...b.plans||[]].some(e=>e.foods!==undefined&&(!Array.isArray(e.foods)||!e.foods.every(n=>typeof n==='string'))))throw Error('Invalid foods')
 if([...b.entries,...b.plans||[]].some(e=>e.servings!==undefined&&(!Number.isFinite(e.servings)||e.servings<=0||e.servings>100)))throw Error('Invalid servings')
 if([...b.entries,...b.plans||[]].some(e=>e.customFruit!==undefined&&(e.kind!=='Meal'||typeof e.customFruit!=='string'||!e.customFruit.trim()||e.customFruit.length>80)))throw Error('Invalid fruit')
 return b
}
export const database=new Promise<IDBDatabase>((resolve,reject)=>{
 const req=indexedDB.open('fitbuddy',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('journal')
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
})
