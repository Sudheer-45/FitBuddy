import {useState} from 'react'
import {ChevronLeft,ChevronRight,Download} from 'lucide-react'
import {makeReport,type Frequency} from './reports'
import {downloadReport} from './reportPdf'
import type {Book} from './data'

export default function Reports({book,today,close}:{book:Book,today:string,close:()=>void}){
 const [mode,select]=useState<Frequency>('Weekly')
 const [back,go]=useState(0)
 const r=makeReport(book,today,mode,back)
 return <main className="trends reports">
 <section><div><small>FITBUDDY</small><h1>Fitness reports</h1></div><button onClick={close}>Back to trends</button></section>
 <section className="reportActions">
 <div className="periodButtons">{(['Weekly','Monthly'] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>{select(m);go(0)}}>{m}</button>)}</div>
 <button className="exportPdf" onClick={()=>downloadReport(r)}><Download size={16}/>Download PDF</button></section>
 <section className="dates"><button aria-label="Previous report" onClick={()=>go(back+1)}><ChevronLeft/></button>
 <strong>{r.range}</strong><button disabled={!back} aria-label="Next report" onClick={()=>go(back-1)}><ChevronRight/></button></section>
 {back>0&&<button onClick={()=>go(0)}>Current {mode==='Weekly'?'week':'month'}</button>}
 <div className="plotCard">
 <h2>{r.mode} summary</h2>
 <p>{r.dates.partial?'In progress · ':''}{r.recorded} of {r.dates.count} days recorded</p>
 <small>Compared with {r.previous}</small>
 <table><thead><tr><th>Metric</th><th>This period</th><th>Previous</th></tr></thead>
 <tbody>{r.rows.map(row=><tr key={row.title}><th scope="row">{row.title}</th>
 <td>{row.value}{row.coverage&&<small>{row.coverage} days</small>}</td>
 <td>{row.previous}{row.oldCoverage&&<small>{row.oldCoverage} days</small>}</td></tr>)}</tbody></table>
 <strong>{r.nutrients}</strong><p>{r.macros}</p>
 </div>
 <div className="reportGrid">{[r.achievements,r.insights].map((lines,i)=><div key={i} className="plotCard">
 <h3>{i?'Your insights':'Achievements'}</h3><ul>{lines.map(s=><li key={s}>{s}</li>)}</ul></div>)}</div>
 <p>{r.notes.join(' ')}</p>
 </main>
}
