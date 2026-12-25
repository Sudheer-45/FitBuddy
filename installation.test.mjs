import {once} from 'node:events'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
process.env.FITBUDDY_TEST='1'
const {server}=await import('./server.mjs')
if(!server.listening)await once(server,'listening')
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage()
 p.setDefaultTimeout(10000)
 await p.goto('http://127.0.0.1:'+server.address().port)
await p.getByRole('button',{name:'Continue as guest'}).click()
 await p.getByLabel('First name').fill('Test')
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 await click('Get started')
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
 await p.locator('.ring').waitFor()
 for(const width of [320,375,768,801,1024,1180,1280]){
  await p.setViewportSize({width,height:800})
  assert.ok(await p.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect()
   const nav=rect('nav.tabs'),study=rect('.studyLink')
   return document.documentElement.scrollWidth<=innerWidth &&
    (nav.top>=study.bottom||nav.right<=study.left)
  }), 'Dashboard layout at '+width)
 }
 await p.context().setOffline(true)
 await p.evaluate(async()=>{
  const m=await (await fetch(document.querySelector('link[rel=manifest]').href)).json()
  if(m.display!=='standalone'||m.scope!=='./')throw Error('Unexpected manifest')
  for(const icon of m.icons.filter(i=>i.type==='image/png')){
   const img=new Image()
   img.src=icon.src
   await img.decode()
   if(img.naturalWidth+'x'+img.naturalHeight!==icon.sizes)throw Error(icon.src)
  }
 })
 await click('Settings')
 await p.locator('.installation summary').click()
 await p.getByText('Offline files ready').waitFor()
 await p.evaluate(()=>window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'),{
  prompt:async()=>{},userChoice:Promise.resolve({outcome:'dismissed'})
 })))
 await click('Install FitBuddy')
 await p.getByText(/Installation dismissed/).waitFor()
 const times=[]
 for(let i=0;i<3;i++){
  await p.reload()
  await p.locator('.ring').waitFor()
  times.push(await p.evaluate(()=>Math.round(performance.now())))
 }
 console.log('PASS: layout, cached icons, simulated install dismissal. Offline dashboard visible (ms)',times)
}finally{await browser?.close();server.close()}
