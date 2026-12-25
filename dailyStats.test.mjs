import {chromium} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
process.env.FITBUDDY_TEST='1'
const {server}=await import('./server.mjs')
if(!server.listening)await once(server,'listening')
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:360,height:800}})
 p.setDefaultTimeout(7000)
 p.on('pageerror',console.error)
 p.on('dialog',async d=>{console.log(d.message());await d.accept()})
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const fill=(name,s)=>p.getByLabel(name,{exact:true}).fill(s)
 await p.goto('http://127.0.0.1:'+server.address().port)
 await click('Continue as guest')
 await fill('First name','Test')
 await click('Get started')

 const panel=p.getByRole('region',{name:'Health statistics'})
 const tap=name=>panel.getByRole('button',{name,exact:true}).click()
 await tap('Add Bowel movements')
 await tap('Add Urinations')
 await tap('Add Urinations')
 await tap('Subtract Urinations')
 await tap('Weekly')
 await panel.getByText('Weekly weight').waitFor()
 assert.equal(await panel.locator('.statGrid b').nth(6).innerText(),'1')
 assert.equal(await panel.locator('.statGrid b').nth(7).innerText(),'1')
 await tap('Previous week')
 assert.equal(await panel.locator('.statGrid b').nth(7).innerText(),'0')
 await tap('Next week')
 await panel.locator('.statDay').last().click()
 assert.equal(await panel.locator('.statGrid b').nth(7).innerText(),'1')
 assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth))
 console.log('PASS mobile counters, corrections, weekly navigation')
}finally{await browser?.close();server.close()}
