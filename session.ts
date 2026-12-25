import {holds,perSide,type Session} from './training'
import type {Book} from './data'

export type Live={
 week:string, index:number, day:string, cursor:number, completed:number[],
 phase:'work'|'rest'|'summary', started:number|null, elapsed:number, total:number
}
export function begin(week:string,index:number,day:string):Live{
 return {week,index,day,cursor:0,completed:[],phase:'work',started:Date.now(),elapsed:0,total:0}
}
export function sets(s:Session){
 return s.items.flatMap((item,exercise)=>Array.from({length:item.sets},(_,i)=>({
  ...item,exercise,number:i+1,seconds:item.reps*(holds.has(item.id)?1:4)*(perSide(item.id)?2:1)
 })))
}
export function validLive(b:Book){
 const r=b.live!
 if(!r||typeof r.week!=='string'||!Number.isInteger(r.index)||r.index<0||r.index>6)return false
 const s=b.training?.[r.week]?.days?.[r.index]
 if(!s?.items.length||!Number.isInteger(r.cursor)||!['work','rest','summary'].includes(r.phase))return false
 const count=sets(s).length
 const summary=r.phase==='summary'
 return r.cursor>=0&&(summary?r.cursor===count:r.cursor<count)&&
 (r.phase!=='rest'||r.cursor>0)&&Array.isArray(r.completed)&&
 r.completed.every((v,i)=>Number.isInteger(v)&&v>=0&&v<r.cursor&&(!i||v>r.completed[i-1]))&&
 s.done===(summary&&r.completed.length>0)&&
 (r.started===null||(!summary&&Number.isSafeInteger(r.started)&&r.started>0))&&
 [r.total,r.elapsed].every(v=>Number.isInteger(v)&&v>=0&&v<=1e9)&&
 typeof r.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.day)&&new Date(r.day).toISOString().startsWith(r.day)
}
export function clock(r:Live,s:Session,now:number){
 const sequence=sets(s)
 const limit=(r.phase==='rest'?sequence[r.cursor-1].rest:sequence[r.cursor]?.seconds||0)*1000
 const spent=Math.min(limit,r.elapsed+(r.started===null?0:Math.max(0,now-r.started)))
 return {limit,spent,left:limit-spent}
}
export type Action='pause'|'resume'|'complete'|'skip'|'next'|'finish'
export function transition(b:Book,action:Action,now=Date.now()):Book{
 const r=b.live
 if(!r||r.phase==='summary')return b
 const week=b.training![r.week],session=week.days[r.index]
 const sequence=sets(session)
 const {spent}=clock(r,session,now)
 const write=(patch:Partial<Live>)=>({...b,live:{...r,...patch}})
 if(action==='pause')return write({started:null,elapsed:spent})
 if(action==='resume')return r.started===null?write({started:now}):b
 const total=r.total+spent
 if(action==='next')return r.phase==='rest'?write({phase:'work',elapsed:0,started:now,total}):b
 if(r.phase==='rest'&&action!=='finish')return b
 const completed=action==='complete'?[...r.completed,r.cursor]:r.completed
 const cursor=action==='finish'?sequence.length:r.cursor+1
 if(cursor<sequence.length){
  const rest=action==='complete'&&sequence[r.cursor].rest>0
  return write({cursor,completed,total,phase:rest?'rest':'work',started:now,elapsed:0})
 }
 const result=write({phase:'summary',completed,cursor,total,started:null,elapsed:0})
 if(!completed.length)return result
 const days=week.days.map((s,i)=>i===r.index?{...s,done:true}:s)
 const workout=r.week+'/'+r.index
 const entry={kind:'Activity',label:session.title+' · '+completed.length+'/'+sequence.length+' sets',day:r.day,
  value:Math.max(1,Math.round(total/60000)),workout}
 return {...result,training:{...b.training,[r.week]:{...week,days}},
  entries:[...b.entries.filter(e=>e.workout!==workout),entry]}
}

