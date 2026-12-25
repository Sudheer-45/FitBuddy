import {downloadFile} from './phone'
import type {FitnessReport} from './reports'

// A single A4 page using standard PDF fonts. Only generated English summaries
// enter this stream; raw profile names, meal labels and workout titles stay out.
export function reportPdf(r:FitnessReport){
 const ink='0.08 0.22 0.19',muted='0.28 0.38 0.36',green='0.09 0.42 0.32'
 const ops:string[]=[]
 function rect(x:number,y:number,w:number,h:number,color:string){
  ops.push(color+' rg '+[x,842-y-h,w,h].join(' ')+' re f')
 }
 function text(x:number,y:number,value:string,size=11,bold=false,color=ink,width=510){
  const plain=value.replace(/[—–]/g,'-').replace(/[^ -~]/g,' ')
  const escaped=plain.replace(/[()\\]/g,c=>'\\'+c)
  const scale=Math.min(100,Math.floor(100*width/Math.max(1,plain.length*size*.54)))
  ops.push('BT /'+(bold?'B':'R')+' '+size+' Tf '+scale+' Tz '+color+' rg '+x+' '+(842-y)+' Td ('+escaped+') Tj ET')
 }
 rect(0,0,595,127,ink)
 text(38,31,'FITBUDDY    /    PERSONAL REPORT',10,true,'0.79 1 0.54')
 text(38,70,r.mode+' fitness report',26,true,'1 1 1')
 text(38,99,r.range+(r.dates.partial?'   /   In progress':''),12,false,'1 1 1')
 text(38,151,'Comparison period: '+r.previous,11,false,muted)
 rect(38,169,519,27,'0.88 0.94 0.91')
 const columns=[47,192,302,374,490]
 ;['Metric','This period','Days','Previous','Days'].forEach((v,i)=>text(columns[i],187,v,10,true))
 r.rows.forEach((row,i)=>{
  const y=196+i*29
  if(i%2===0)rect(38,y,519,29,'0.96 0.97 0.96')
  ;[row.title,row.value,row.coverage,row.previous,row.oldCoverage].forEach((v,j)=>
    text(columns[j],y+19,v,11,j===1,j===1?green:ink,[138,104,66,108,60][j]))
 })
 text(38,396,r.nutrients,12,true)
 text(38,415,r.macros,11,false,muted)
 let y=452
 function block(title:string,lines:string[]){
  text(38,y,title,15,true,green)
  y+=22
  for(const line of lines){
   rect(39,y-7,5,5,green)
   text(53,y,line,11,false,ink,495)
   y+=20
  }
  y+=13
 }
 block('Achievements',r.achievements)
 block('Your insights',r.insights)
 rect(38,727,519,1,'0.8 0.86 0.83')
 r.notes.forEach((line,i)=>text(38,747+i*15,line,9,false,muted))
 text(38,812,'FITBUDDY     /     '+r.recorded+' of '+r.dates.count+' days recorded',9,true,green)
 text(531,812,'1 / 1',9,true)
 const stream=ops.join('\n')+'\n'
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 4 0 R /B 5 0 R >> >> /Contents 6 0 R >>',
 '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
 '<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream']
 let pdf='%PDF-1.4\n'
 const offsets=objects.map((obj,i)=>{
  const pos=pdf.length
  pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'
  return pos
 })
 const start=pdf.length
 pdf+='xref\n0 7\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')
 return pdf+'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n'
}
export function downloadReport(r:FitnessReport){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([reportPdf(r)],{type:'application/pdf'}))
 a.download='FitBuddy-'+r.mode+'-'+r.dates.start+'-to-'+r.dates.end+'.pdf'
 downloadFile(a)
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

