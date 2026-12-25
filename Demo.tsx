import {useEffect,useRef,useState} from 'react'
import {Play,Pause,RotateCcw} from 'lucide-react'
import {demos,frame} from './poses'
import './demo.css'
const ink='#1b443e',skin='#bd7850',far='#77948e',mint='#16a486'
function Figure({id,t}:{id:string,t:number}){
 const {p,u}=frame(id,t)
 const {front,prop}=demos[id]
 const [x,y,h,j,k,l,m,n,e,g,w,z,K,L,M,N,E,G,W,Z]=p
 const theta=Math.atan2(y-j,x-h)
 const prone=prop==='prone'
 const cx=x+21*Math.cos(theta),cy=Math.min(150,y+21*Math.sin(theta)+(id==='dumbbell-shrug'?7*u:0))
 const s=front?17:0,hip=front?8:0
 const machine=['footplate','row','press','pulley','curl','roller'].includes(prop!)
 const line=(x1:number,y1:number,x2:number,y2:number,color:string,width:number)=>
  <line {...{x1,y1,x2,y2}} stroke={color} strokeWidth={width} strokeLinecap="round"/>
 function leg(a:number,b:number,c:number,d:number,side:number){
  const color=side===1?ink:far
  const foot=prop==='toes'||prop==='toeWall'||prop==='weightToes'
 const flat=Math.abs(d-b)<15&&d>=140
 const toes=['forearm-plank','push-up','close-grip-push-up','shoulder-taps','mountain-climber','bear-hover'].includes(id)&&c<80
  const dx=front?side*7:flat?(c<a?-5:9):10
 const dy=prone?-4:foot||toes?157-d:flat?5:3
  return <g>{line(h+side*hip,j,a,b,color,13)}{line(a,b,c,d,color,9)}
  {line(c,d,c+dx,d+dy,side===1?'#102c33':'#556f69',7)}</g>
 }
 function arm(a:number,b:number,c:number,d:number,side:number){
  const color=side===1?skin:'#935b42'
  const sh=x+side*s
  return <g>{line(sh,y,a,b,color,8)}{line(a,b,c,d,color,7)}
  {line(sh,y,sh+(a-sh)*.42,y+(b-y)*.42,side===1?mint:'#0c7162',11)}
  <circle cx={c} cy={d} r="4" fill={color}/>
  {d>=153&&prop==='mat'&&line(c,157,c+9,157,color,5)}
  {['weight','weightToes','hammer'].includes(prop!)&&<g transform={'translate('+c+' '+d+') rotate('+(prop==='hammer'?90:0)+')'}>
  {line(-7,0,7,0,ink,3)}{[-6,6].map(i=><rect key={i} x={i-2.5} y="-6" width="5" height="12" rx="2" fill="#152e3a"/>)}</g>}</g>
 }
 return <svg viewBox="0 0 240 180" role="img" aria-label={id.replaceAll('-',' ')+' movement illustration'}>
 <rect x="0" y="0" width="240" height="180" fill="#edf6ef"/>
 {prop!=='prone'&&line(14,161,226,161,'#c1d6cd',2)}
 {prop==='mat'&&line(11,161,220,161,'#8ec9b3',4)}
 {prop==='panel'&&<rect x="36" width="168" height="160" fill="#cce3d9"/>}
 {prop==='backWall'&&line(87,18,87,158,far,5)}
 {(prop==='wall'||prop==='toeWall')&&line(175,16,175,158,far,6)}
 {(machine||prop==='chair')&&<g>{line(80,127,125,127,far,8)}{line(84,128,84,157,far,5)}{line(122,128,122,157,far,5)}
 {prop!=='row'&&line(84,127,84,65,far,7)}</g>}
 {machine&&prop!=='roller'&&prop!=='curl'&&line(199,18,199,158,far,6)}
 {prop==='footplate'&&line(m+3,n-18,m+11,n+14,ink,5)}
 {prop==='roller'&&line(133,118,m,n,far,4)}
 {prop==='row'&&<>{line(114,85,114,112,far,6)}{line(200,92,w,z,ink,2)}</>}
 {prop==='press'&&line(197,33,w,z,far,4)}
 {prop==='curl'&&line(103,90,130,108,far,8)}
 {(prop==='pulley'||prop==='cable')&&<>{line(199,158,199,9,far,6)}{line(199,9,prop==='pulley'?121:166,9,far,5)}{line(prop==='pulley'?121:166,9,w,z,ink,2)}</>}
 {leg(K,L,M,N,-1)}{arm(E,G,W,Z,-1)}
 {line(x,y,cx,cy,skin,9)}
 {line(x,y,h,j,mint,front?29:19)}
 {front&&line(x-s,y,x+s,y,mint,11)}
 {leg(k,l,m,n,1)}
 {line(h-hip,j,h+hip,j,ink,front?17:13)}
 <g transform={'translate('+cx+' '+cy+') rotate('+(theta*180/Math.PI+90)+')'}>
 <circle r="10" fill={skin}/><path d="M-10 3 Q-15 -10 -2 -11 Q9 -12 11 -5 L1 -4 L-6 -1 L-7 4Z" fill="#233939"/>
 {!front&&<circle cx="6" cy="0" r="1.3" fill={ink}/>}</g>
 {arm(e,g,w,z,1)}
 {prop==='squeeze'&&[-1,1].map(d=><path key={d} d={'M'+(120+d*(14-u*6))+' 50 l'+(-d*5)+' 8 l'+(d*4)+' 5'} stroke="#e7ff94" strokeWidth="3" fill="none"/>)}
 {prop==='roller'&&<circle cx={m} cy={n-6} r="7" fill={far}/>}
 {['press','curl','row','pulley','cable'].includes(prop!)&&line(w,z-6,w,z+6,ink,4)}
 {prone&&<text x="120" y="173" fontSize="9" textAnchor="middle" fill={ink}>Top view · Lift arms slightly</text>}
 </svg>
}
export default function Demo({id}:{id:string}){
 const ref=useRef<HTMLDivElement>(null)
 const [visible,show]=useState(false)
 const [play,run]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [slow,speed]=useState(false)
 const [t,seek]=useState(0)
 useEffect(()=>{
  const obs=new IntersectionObserver(([entry])=>show(entry.isIntersecting&&entry.intersectionRect.height>0))
  obs.observe(ref.current!)
  return ()=>obs.disconnect()
 },[])
 useEffect(()=>{
  if(!visible||!play)return
  let prev=performance.now()
  const timer=setInterval(()=>{
   const now=performance.now(),step=Math.min(100,now-prev)/(slow?9000:4500)
   prev=now;seek(v=>(v+step)%1)
  },40)
  return ()=>clearInterval(timer)
 },[visible,play,slow])
 return <div className="demo" ref={ref}>
 {visible&&<Figure id={id} t={t}/>}
 <div className="demoBar"><button type="button" aria-label={play?'Pause demo':'Play demo'} onClick={()=>run(!play)}>{play?<Pause size={16}/>:<Play size={16}/>}</button>
 <input type="range" aria-label="Movement position" min="0" max="1000" value={Math.round(t*1000)} onChange={e=>{run(false);seek(+e.target.value/1000)}}/>
 <button type="button" aria-label="Replay demo" onClick={()=>{seek(0);run(true)}}><RotateCcw size={16}/></button>
 <button type="button" aria-label="Slow motion" aria-pressed={slow} onClick={()=>speed(!slow)}>{slow?'0.5×':'1×'}</button></div>
 <small>{demos[id].hold?'Hold position · Illustrative timing':'Movement guide · Follow your own pace'}</small>
 </div>
}
