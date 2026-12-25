// Coordinates are projected landmarks in a 240 x 180 stage.
// Shoulder, hip, knee, ankle, elbow, wrist, then optional far knee/ankle and elbow/wrist.
type Frame=number[]
type Demo={a:Frame,b:Frame,mid?:Frame,front?:boolean,prop?:string,hold?:boolean}
const stand=[120,46,120,90,120,122,120,154,120,71,120,95]
const reach=[...stand.slice(0,8),145,46,169,46]
const squat=[114,76,92,114,125,116,120,154,139,76,163,76]
const bent=[139,67,101,90,125,121,120,154,139,92,139,116]
const seat=[99,74,99,118,133,118,133,154,99,99,122,107]
const back=[66,149,112,149,132,121,154,154,91,151,115,153]
const bridge=[66,149,106,130,137,115,154,154,91,151,115,153]
const four=[135,102,90,102,90,154,55,154,135,128,135,154]
const plank=[163,103,120,119,87,132,55,145,163,128,163,154]
const low=[174,136,128,140,92,143,56,146,150,126,163,154]
const side=[67,146,113,148,148,150,184,152,91,131,105,152]
const sitMachine=[...seat.slice(0,8),99,99,120,111]
const calf=[120,35,120,79,120,111,120,143,120,60,120,84]
const front=[120,46,120,90,141,121,151,154,147,70,151,94]
const pair=(a:Frame,b:Frame,prop='',mid?:Frame):Demo=>({a,b,prop,mid})
const face=(a:Frame,b:Frame,prop='',mid?:Frame):Demo=>({...pair(a,b,prop,mid),front:true})
const arms=(base:Frame,...arms:number[])=>[...base.slice(0,8),...arms]
const legs=(base:Frame,k:number,y:number,x:number,z:number)=>[...base.slice(0,4),k,y,x,z,...base.slice(8,12)]
const press=arms(sitMachine,89,98,112,82)
const curl=arms(stand,120,71,132,50)
const half=arms(stand,120,71,144,71)
const seatedExtend=legs(seat,133,118,169,118)
const prone=[120,122,120,85,134,56,134,22,158,108,170,132]
const split=[123,54,120,98,136,125,152,154,145,68,126,80,101,126,83,150]
const lunge=[123,79,120,123,152,122,152,154,145,93,126,105,106,151,75,144]
export const demos:Record<string,Demo>={
 'bodyweight-squat':pair(reach,squat),
 'sumo-squat':face([120,54,120,98,143,126,160,154,149,74,124,68],[120,84,120,128,162,125,160,154,149,104,124,98]),
 'split-squat':pair(split,lunge),
 'reverse-lunge':pair([152,46,152,90,152,122,152,154,174,60,155,72,152,122,152,154],lunge,'',split),
 'side-lunge':face([120,64,120,108,155,131,184,154,150,83,125,80],[166,81,161,125,188,124,184,154,196,100,171,97,101,138,56,154]),
 'sit-to-stand':pair(arms(seat,124,74,148,74),[133,46,133,90,133,122,133,154,158,46,182,46],'chair',[132,72,108,109,141,118,133,154,157,72,181,72]),
 'seated-knee-extension':pair(seat,seatedExtend,'chair',legs(seat,133,118,158,144)),
 'calf-raise':pair(stand,calf,'toes'),
 'single-leg-calf-raise':pair([...reach,118,122,92,140],[120,35,120,79,120,111,120,143,144,40,169,46,118,111,92,129],'toeWall'),
 'wall-sit':{...pair([99,57,99,101,119,128,133,154,124,57,148,57],arms(seat,124,74,148,74),'backWall'),hold:true},
 'glute-bridge':pair(back,bridge,'mat'),
 'single-leg-bridge':pair([...back,131,120,150,91],[...bridge,133,110,160,90],'mat'),
 'bridge-march':pair(bridge,[...bridge,105,96,80,75],'mat'),
 'clamshell':pair(legs(side,144,138,167,153),[...legs(side,135,119,167,153),144,138,167,153],'mat'),
 'side-lying-leg-raise':pair(side,[...legs(side,142,128,171,108),148,150,184,152],'mat'),
 'hip-hinge':pair(stand,bent),
 'donkey-kick':pair(four,[...legs(four,42,102,42,67),90,154,55,154],'mat',[...legs(four,57,137,32,112),90,154,55,154]),
 'bird-dog':pair(four,[135,102,90,102,45,102,10,102,135,128,135,154,90,154,55,154,161,102,187,102],'mat',[135,102,90,102,58,134,24,133,135,128,135,154,90,154,55,154,153,120,171,138]),
 'dead-bug':pair([66,149,112,149,112,114,146,114,66,124,66,100],[66,149,112,149,112,114,146,114,42,144,18,140,145,141,179,133,66,124,66,100],'mat',[66,149,112,149,112,114,146,114,48,131,30,113,131,120,165,120,66,124,66,100]),
 'heel-slide':pair(back,[...legs(back,146,148,180,154),132,121,154,154],'mat'),
 'crunch':pair(arms(back,90,140,114,132),[72,126,112,149,132,121,154,154,96,122,120,118],'mat'),
 'forearm-plank':{...pair([160,129,116,129,116,154,81,154,160,154,184,154],[160,129,115,136,80,141,45,146,160,154,184,154],'mat'),hold:true},
 'side-plank':{...pair([67,127,108,148,143,151,178,154,90,112,109,129,143,151,178,154,67,154,91,154],[67,127,111,137,145,145,178,154,90,108,111,120,145,145,178,154,67,154,91,154],'mat'),hold:true},
 'shoulder-taps':pair(plank,[...arms(plank,143,120,161,105),87,132,55,145,163,128,163,154],'mat'),
 'mountain-climber':pair(plank,[...legs(plank,149,137,116,149),87,132,55,145],'mat'),
 'bear-hover':{...pair(four,[135,102,90,102,90,143,56,145,135,128,135,154],'mat'),hold:true},
 'wall-push-up':pair([120,48,114,92,110,123,106,154,145,48,169,48],[143,55,128,96,117,125,106,154,149,75,169,48],'wall'),
 'knee-push-up':pair([163,103,126,129,90,154,56,154,163,128,163,154],[174,136,129,145,90,154,56,154,150,126,163,154],'mat'),
 'push-up':pair(plank,low,'mat'),
 'close-grip-push-up':pair(plank,[171,131,126,137,91,142,56,146,146,131,163,154],'mat'),
 'arm-circles':face(arms(front,162,46,187,46),arms(front,162,46,187,46),'circles'),
 'wall-slide':face(arms(front,161,62,161,37),arms(front,153,28,155,5),'panel'),
 'scapular-squeeze':face(arms(front,150,68,153,92),arms(front,141,71,143,95),'squeeze'),
 'prone-w-raise':face(prone,arms(prone,154,112,165,136),'prone'),
 'prone-y-raise':face(arms(prone,157,137,174,155),arms(prone,155,135,170,150),'prone'),
 'dumbbell-curl':pair(stand,curl,'weight',half),
 'hammer-curl':pair(stand,curl,'hammer',half),
 'lateral-raise':face(front,arms(front,163,49,187,46),'weight',arms(front,156,62,175,77)),
 'front-raise':pair(stand,[...reach,120,122,120,154,120,71,120,95],'weight',arms(stand,138,64,155,81)),
 'dumbbell-squat':pair(stand,arms(squat,114,101,114,125),'weight'),
 'romanian-deadlift':pair(stand,bent,'weight'),
 'bent-over-row':pair(bent,arms(bent,114,62,120,86),'weight',arms(bent,121,84,137,103)),
 'dumbbell-shrug':face(front,[120,39,120,90,141,121,151,154,147,63,151,87],'weight'),
 'dumbbell-calf-raise':pair(stand,calf,'weightToes'),
 'single-leg-deadlift':pair(stand,[163,81,119,90,124,122,120,154,163,106,163,130,87,97,55,104],'',[143,54,116,90,123,122,120,154,143,79,143,103,94,114,72,138]),
 'leg-press':pair(legs(seat,121,91,153,100),legs(seat,132,110,166,102),'footplate'),
 'machine-chest-press':pair(press,arms(seat,124,74,148,74),'press'),
 'seated-row':pair(arms(seat,124,83,148,92),arms(seat,80,91,104,99),'row'),
 'lat-pulldown':pair(arms(seat,110,52,121,30),arms(seat,92,98,115,85),'pulley',arms(seat,122,61,122,36)),
 'seated-leg-curl':pair(seatedExtend,legs(seat,133,118,122,152),'roller',legs(seat,133,118,154,146)),
 'machine-leg-extension':pair(seat,seatedExtend,'roller',legs(seat,133,118,158,144)),
 'machine-biceps-curl':pair(arms(seat,117,92,139,103),arms(seat,117,92,109,69),'curl',arms(seat,117,92,138,79)),
 'cable-triceps-pushdown':pair(half,arms(stand,120,71,127,94),'cable',arms(stand,120,71,139,86))
}
export function frame(id:string,t:number){
 const {a,b,mid,front,prop,hold}=demos[id]
 const f=hold?Math.min(1,t*4,(1-t)*4):Math.min(1,t*2.3,(1-t)*2.3)
 const u=(1-Math.cos(Math.PI*f))/2
 function expand(p:Frame){
  const [x,y,h,,k,l,m,n,e,g,w,z]=p
  return [...p.slice(0,12),p[12]??(front?2*h-k:k),p[13]??l,p[14]??(front?2*h-m:m),p[15]??n,
   p[16]??(front?2*x-e:e),p[17]??g,p[18]??(front?2*x-w:w),p[19]??z]
 }
 const from=expand(mid&&u>.5?mid:a),to=expand(mid&&u<=.5?mid:b)
 const v=mid?(u>.5?2*u-1:2*u):u
 const p=from.map((x,i)=>x+(to[i]-x)*v)
 if(prop==='circles'){
  const angle=4*Math.PI*t
  p[9]=p[17]=46+6*Math.sin(angle)
  p[11]=p[19]=46+13*Math.sin(angle)
  p[10]+=4*Math.cos(angle);p[18]-=4*Math.cos(angle)
 }
 return {p,u}
}
