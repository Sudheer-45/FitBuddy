import {localStamp,offset} from './sleep'

export const presets={
 Study:{focus:25,rest:5,target:4},
 Exam:{focus:45,rest:10,target:6}
}
export type Settings={mode:'Study'|'Exam',topic:string,exam:string,focus:number,rest:number,target:number,bed:string,wake:string}
export type Block={day:string,topic:string,minutes:number}
export type Timer={phase:'Focus'|'Break'|'Movement',started:number|null,left:number,day:string}
export type StudyData={prefs:Settings,history:Block[],timer?:Timer}
export const defaults:Settings={...presets.Study,mode:'Study',topic:'',exam:'',bed:'22:30',wake:'06:30'}
const integer=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max
const date=(d:string)=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&offset(d,0)===d
const clock=(s:string)=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s)
const topic=(s:string)=>typeof s==='string'&&s.length<=64
export function validStudy(s:StudyData){
 const p=s?.prefs,t=s?.timer
 return p&&['Study','Exam'].includes(p.mode)&&topic(p.topic)&&(p.exam===''||date(p.exam))&&
 integer(p.focus,1,120)&&integer(p.rest,3,60)&&integer(p.target,1,20)&&clock(p.bed)&&clock(p.wake)&&p.bed!==p.wake&&
 Array.isArray(s.history)&&s.history.every(b=>b&&date(b.day)&&topic(b.topic)&&integer(b.minutes,1,120))&&
 (t===undefined||t&&['Focus','Break','Movement'].includes(t.phase)&&date(t.day)&&integer(t.left,0,7200000)&&
 (t.started===null||Number.isSafeInteger(t.started)&&t.started>=0))
}
export function untilBed(p:Settings,now:number){
 const stamp=localStamp(new Date(now)),time=stamp.slice(11),day=stamp.slice(0,10)
 const sleeping=p.bed>p.wake?time>=p.bed||time<p.wake:time>=p.bed&&time<p.wake
 if(sleeping)return 0
 const cutoff=new Date((p.bed>time?day:offset(day,1))+'T'+p.bed)
 return Math.max(0,+cutoff-now)
}
export function remaining(t:Timer,now:number){
 return Math.max(0,t.left-(t.started===null?0:Math.max(0,now-t.started)))
}
export function pause(t:Timer,now:number):Timer{
 return {...t,left:remaining(t,now),started:null}
}
export function timer(phase:Timer['phase'],minutes:number,now:number):Timer{
 return {phase,started:now,left:minutes*60000,day:localStamp(new Date(now)).slice(0,10)}
}
export function breakMinutes(s:StudyData,day:string){
 const count=s.history.filter(b=>b.day===day).length
 return count&&count%4===0?Math.max(15,s.prefs.rest):s.prefs.rest
}
export function finishFocus(s:StudyData,now:number):StudyData{
 const t=s.timer
 if(!t||t.phase!=='Focus'||remaining(t,now))return s
 return {...s,timer:undefined,history:[...s.history,{day:t.day,topic:s.prefs.topic,minutes:s.prefs.focus}]}
}
export function agenda(s:StudyData,now:number){
 const day=localStamp(new Date(now)).slice(0,10)
 const done=s.history.filter(b=>b.day===day)
 const p=s.prefs,available=untilBed(p,now)
 const blocks:{start:string,end:string,number:number,breakBefore:number}[]=[]
 const at=(ms:number)=>localStamp(new Date(now+ms)).slice(11)
 let used=0
 for(let n=done.length;n<p.target;n++){
  const breakBefore=blocks.length?(n%4===0?Math.max(15,p.rest):p.rest):0
  used+=breakBefore*60000
  if(used+p.focus*60000>available)break
  const start=at(used)
  used+=p.focus*60000
  blocks.push({start,end:at(used),number:n+1,breakBefore})
 }
 return {done,fit:blocks.length,blocks,minutes:done.reduce((sum,b)=>sum+b.minutes,0),available}
}
export function mmss(ms:number){
 const seconds=Math.ceil(ms/1000)
 return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}

