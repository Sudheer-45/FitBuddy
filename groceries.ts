import type {Book} from './data'
import {components} from './homeFood'
import {offset} from './sleep'

// Approximate main ingredients per catalogue portion. Grains and pulses are dry weights.
export const recipes:Record<string,Record<string,number>>={
 Idli:{'Idli batter':60},'Plain dosa':{'Dosa batter':100,Oil:5},
 Pesarattu:{'Whole green gram':45,Ginger:3,Oil:5},Upma:{Semolina:50,Onion:25,Oil:5},
 Poha:{'Flattened rice':50,Onion:25,Peanuts:8,Oil:5},'Medu vada':{'Urad dal':25,Oil:10},
 Pongal:{Rice:40,'Moong dal':20,Ghee:5},Uttapam:{'Dosa batter':100,Onion:25,Tomato:25,Oil:5},
 Rice:{Rice:65},'Brown rice':{'Brown rice':65},Chapati:{Atta:30},'Jowar roti':{'Jowar flour':35},
 'Ragi mudde':{'Ragi flour':50},'Lemon rice':{Rice:65,Lemon:0.5,Peanuts:8,Oil:5},
 'Curd rice':{Rice:50,Curd:100},'Vegetable pulao':{Rice:55,Carrot:30,Peas:25,Onion:25,Oil:5},
 Khichdi:{Rice:40,'Moong dal':20,Ghee:5},Dal:{'Toor dal':50,Oil:5},
 'Tomato dal':{'Toor dal':50,Tomato:80,Oil:5},Sambar:{'Toor dal':15,Tomato:30,Carrot:25,Tamarind:3},
 Rasam:{Tomato:60,Tamarind:5},'Chana curry':{Chickpeas:35,Onion:25,Tomato:35,Oil:5},
 Rajma:{'Kidney beans':35,Onion:25,Tomato:35,Oil:5},'Bhindi fry':{Okra:90,Oil:7},
 'Potato curry':{Potato:100,Onion:25,Oil:5},'Paneer curry':{Paneer:60,Tomato:40,Onion:30,Oil:5},
 'Coconut chutney':{Coconut:20,'Roasted chana':5},'Peanut chutney':{Peanuts:17,Tamarind:2},
 Curd:{Curd:100},Buttermilk:{Curd:75},Milk:{Milk:200},Banana:{Banana:1},Apple:{Apple:1},
 Guava:{Guava:100},Papaya:{Papaya:145},'Roasted peanuts':{Peanuts:30},'Roasted chana':{'Roasted chana':30},
 'Boiled egg':{Eggs:1},'Chicken curry':{Chicken:90,Onion:30,Tomato:35,Oil:5},
 'Fish curry':{Fish:90,Tomato:40,Onion:25,Tamarind:4,Oil:5},
 'Chicken biryani':{'Basmati rice':55,Chicken:75,Curd:25,Onion:30,Oil:8},Omelette:{Eggs:1,Oil:5},
 'Potato fry':{Potato:125,Oil:8},Carrot:{Carrot:78},Cucumber:{Cucumber:99},Broccoli:{Broccoli:148},
 Cauliflower:{Cauliflower:99},'Bell pepper':{'Bell pepper':148}
}
const departments:Record<string,string[]>={
 Fruits:['Apple','Banana','Papaya','Guava','Lemon'],
 Vegetables:['Onion','Okra','Tomato','Carrot','Potato','Cucumber','Broccoli','Cauliflower','Bell pepper','Peas','Ginger','Coconut'],
 'Dairy & eggs':['Milk','Curd','Paneer','Eggs','Ghee'],
 'Meat & fish':['Chicken','Fish'],
 'Batter & pantry':['Idli batter','Dosa batter','Oil','Tamarind','Peanuts','Roasted chana']
}
export const categories=[...Object.keys(departments),'Grains & pulses','Extras']
export type Extra={day:string,name:string,amount:string,id:string}
export type Shopping={checked:Record<string,number>,extras:Extra[]}
export function validShopping(s:Shopping){
 return s&&s.checked&&typeof s.checked==='object'&&!Array.isArray(s.checked)&&
 Object.values(s.checked).every(v=>Number.isFinite(v)&&v>0)&&Array.isArray(s.extras)&&
 s.extras.every(e=>e&&typeof e.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(e.day)&&offset(e.day,0)===e.day&&
 typeof e.name==='string'&&e.name.trim()&&e.name.length<=80&&typeof e.amount==='string'&&e.amount.length<=40&&
 typeof e.id==='string'&&/^[a-z0-9-]{1,64}$/i.test(e.id))&&new Set(s.extras.map(e=>e.id)).size===s.extras.length
}
export function quantity(name:string,n:number){
 if(['Apple','Banana','Lemon','Eggs'].includes(name))return Math.ceil(n)+' pcs'
 const liquid=name==='Milk'||name==='Oil'
 return n>=1000?+(n/1000).toFixed(3)+(liquid?' L':' kg'):Math.ceil(n)+(liquid?' ml':' g')
}
export type Line={name:string,amount:string,category:string,keys:[string,number][],extra?:Extra}
// Drop checks for supplies no longer needed, so a future plan starts fresh.
export function removePlan(book:Book,entry:Entry,eaten:boolean):Book{
 const next={...book,plans:book.plans?.filter(p=>p!==entry),entries:eaten?[...book.entries,entry]:book.entries}
 if(!book.shopping)return next
 const checked={...book.shopping.checked}
 const remaining=new Map(groceries(next,entry.day,1).lines.flatMap(l=>l.keys))
 for(const key of Object.keys(checked)){
  if(!key.startsWith(entry.day+'/'))continue
  const amount=remaining.get(key)
  if(amount)checked[key]=Math.min(amount,checked[key])
  else delete checked[key]
 }
 return {...next,shopping:{...book.shopping,checked}}
}
export function groceries(book:Book,start:string,length:number){
 const end=offset(start,length-1)
 const inside=(e:{day:string})=>e.day>=start&&e.day<=end
 const plans=(book.plans||[]).filter(inside)
 const unknown:string[]=[]
 const totals=new Map<string,Map<string,number>>()
 for(const e of plans){
  const foods=components(e)
  const servings=e.servings??(foods.length===1?Number(e.label.match(/ × ([\d.]+) \(/)?.[1])||1:1)
  if(!foods.length||foods.some(f=>!Object.hasOwn(recipes,f))){unknown.push(e.day+' · '+e.label);continue}
  for(const food of foods)for(const [name,n] of Object.entries(recipes[food])){
   const days=totals.get(name)??new Map<string,number>()
   days.set(e.day,(days.get(e.day)||0)+Math.round(n*servings*100))
   totals.set(name,days)
  }
 }
 const lines:Line[]=[]
 for(const [name,days] of totals){
  const category=Object.keys(departments).find(k=>departments[k].includes(name))||'Grains & pulses'
  const amount=quantity(name,[...days.values()].reduce((a,b)=>a+b,0)/100)
  lines.push({name,amount,category,keys:Array.from(days,([day,n])=>[day+'/'+name,n])})
 }
 for(const e of book.shopping?.extras.filter(inside)||[])lines.push({name:e.name,amount:e.amount,category:'Extras',extra:e,keys:[['extra/'+e.id,1]]})
 const checked=(line:Line)=>line.keys.every(([key,n])=>(book.shopping?.checked[key]||0)>=n)
 return {plans,unknown,end,lines:lines.sort((a,b)=>a.name.localeCompare(b.name)),checked}
}

