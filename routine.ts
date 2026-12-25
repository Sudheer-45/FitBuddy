export type Item={id:string,title:string,alarm:boolean,at:number,done:boolean}
export type Routine={steps:Record<string,number>,goal:number,items:Item[]}
export const defaults:Routine={steps:{},goal:8000,items:[]}
export function validRoutine(r:Routine){
 const count=(n:number)=>Number.isInteger(n)&&n>=0&&n<=200000
 return !!r&&count(r.goal)&&r.goal>0&&!!r.steps&&typeof r.steps==='object'&&!Array.isArray(r.steps)&&
 Object.entries(r.steps).every(([d,n])=>/^\d{4}-\d\d-\d\d$/.test(d)&&new Date(d).toISOString().startsWith(d)&&count(n))&&
 Array.isArray(r.items)&&r.items.every(i=>i&&typeof i.id==='string'&&/^[a-f0-9-]{36}$/.test(i.id)&&typeof i.title==='string'&&!!i.title.trim()&&i.title.length<=100&&typeof i.alarm==='boolean'&&typeof i.done==='boolean'&&Number.isSafeInteger(i.at)&&i.at>=(i.alarm?1:0)&&i.at<253402300800000)&&new Set(r.items.map(i=>i.id)).size===r.items.length
}
export function nextWake(time:string,now=new Date()){
 const next=new Date(now)
 const [h,m]=time.split(':').map(Number)
 next.setHours(h,m,0,0)
 if(next<=now)next.setDate(next.getDate()+1)
 return +next
}
export function detector(){
 let baseline=0,armed=true,last=-Infinity
 return (strength:number,ms:number)=>{
  if(!Number.isFinite(strength)||strength<3)return false
  if(!baseline)baseline=strength
  const delta=strength-baseline
  baseline+=delta*0.08
  if(delta<0.55)armed=true
  if(!armed||delta<1.55||ms-last<300)return false
  last=ms;armed=false
  return true
 }
}
export function calendar(i:Item){
 const stamp=(ms:number)=>new Date(ms).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 const title=i.title.replace(/\\/g,'\\\\').replace(/[\r\n]+/g,' ').replace(/[,;]/g,'\\$&')
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FitBuddy//Routine//EN','BEGIN:VEVENT','UID:'+i.id+'@fitbuddy','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(i.at),'DTEND:'+stamp(i.at+60000),'SUMMARY:'+title,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:FitBuddy reminder','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
