export type Night={bed:string,wake:string,awake:number,quality:number,onset?:number}
export type Nap=Night&{date:string}
export type Pending={start:string,end?:string,nap:boolean}
export type Diary=Record<string,Night>
export const ratings=['Very poor','Poor','Fair','Good','Excellent']
export function offset(day:string,n:number){
 const d=new Date(day)
 d.setUTCDate(d.getUTCDate()+n)
 return d.toISOString().slice(0,10)
}
function minutes(time:string){
 const [h,m]=time.split(':').map(Number)
 return h*60+m
}
export function duration(n:Night){
 return (minutes(n.wake)-minutes(n.bed)+1440)%1440-n.awake-(n.onset??0)
}
export function pretty(value:number){
 const n=Math.round(value)
 return Math.floor(n/60)+'h '+String(n%60).padStart(2,'0')+'m'
}
export function validDiary(value:Diary){
 const time=(v:string)=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)
 return value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([date,n])=>
 /^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&offset(date,0)===date&&
 n&&time(n.bed)&&time(n.wake)&&Number.isInteger(n.awake)&&n.awake>=0&&duration(n)>0&&
 (n.onset===undefined||Number.isInteger(n.onset)&&n.onset>=0)&&
 Number.isInteger(n.quality)&&n.quality>=0&&n.quality<=5)
}
export function week(data:Diary,end:string){
 const days=Array.from({length:7},(_,i)=>offset(end,i-6))
 const entries=days.map(day=>data[day]).filter(Boolean)
 const mean=(f:(n:Night)=>number)=>entries.length?entries.reduce((a,n)=>a+f(n),0)/entries.length:null
 const rated=entries.filter(n=>n.quality)
 return {days,count:entries.length,average:mean(duration),quality:rated.length?rated.reduce((s,n)=>s+n.quality,0)/rated.length:null}
}
export function localStamp(d=new Date()){
 return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
export function validStamp(s:string){
 return typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)&&Number.isFinite(Date.parse(s+'Z'))&&new Date(s+'Z').toISOString().slice(0,16)===s
}
export const span=(a:string,b:string)=>(Date.parse(b+'Z')-Date.parse(a+'Z'))/60000
export function bounds(date:string,n:Night){
 return [(n.bed>n.wake?offset(date,-1):date)+'T'+n.bed,date+'T'+n.wake]
}
export function overlap(date:string,n:Night,data:Diary,naps:Nap[]){
 const [a,b]=bounds(date,n)
 const hit=(d:string,v:Night)=>{const [x,y]=bounds(d,v);return x<b&&a<y}
 return Object.entries(data).some(([d,v])=>hit(d,v))||naps.some(v=>hit(v.date,v))
}
// Average around the clock so 23:50 and 00:10 centre on midnight.
export function routine(nights:Night[],field:'bed'|'wake'){
 const times=nights.map(n=>minutes(n[field]))
 const angle=Math.PI/720
 const x=times.reduce((s,t)=>s+Math.cos(t*angle),0)
 const y=times.reduce((s,t)=>s+Math.sin(t*angle),0)
 if(Math.hypot(x,y)<0.001)return null
 const centre=(Math.round(Math.atan2(y,x)/angle)+1440)%1440
 const deviation=Math.round(times.reduce((s,t)=>s+Math.min(Math.abs(t-centre),1440-Math.abs(t-centre)),0)/times.length)
 return {time:[Math.floor(centre/60),centre%60].map(v=>String(v).padStart(2,'0')).join(':'),deviation}
}

