import {once} from 'node:events'
process.env.FITBUDDY_TEST='1'
const {server}=await import('./server.mjs')
if(!server.listening)await once(server,'listening')
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
let browser
try{
browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({viewport:{width:375,height:800}})
p.setDefaultTimeout(5000)
p.on('pageerror',console.error)
p.on('dialog',d=>d.accept())
await p.context().route(/^https?:\/\/(?!127\.0\.0\.1:)/,r=>r.abort())
await p.goto('http://127.0.0.1:'+server.address().port)
await p.getByRole('button',{name:'Continue as guest'}).click()
const click=name=>p.getByRole('button',{name,exact:true}).click()
await p.getByLabel('First name').fill('Sai')
await click('Get started')
await p.evaluate(async()=>{await navigator.serviceWorker.ready})

await p.reload()
await p.context().setOffline(true)
assert.equal(await p.getByRole('button',{name:'Coach'}).count(),0)
assert.equal(await p.locator('.dinner,.basket').count(),0)
await click('Add vegetable')
assert.equal(await p.locator('.matches button').count(),25)
assert(!/fry|curry/i.test(await p.locator('.matches').innerText()))
await click('Fruits')
assert.equal(await p.locator('.matches button').count(),64)
await p.getByLabel('Meal name').fill('మామిడి')
await p.locator('.matches button').filter({hasText:'Mango'}).click()
await click('Save')
await p.locator('.produce').getByText('Mango').waitFor()
await click('Add fruit')
await p.getByLabel('Meal name').fill('Local variety')
await p.getByLabel('Total (kcal)').fill('55')
await click('Save')
await p.locator('.produce').getByText(/Local variety/).waitFor()
console.log('PASS produce, Telugu, custom fruit and removed sections')
}finally{await browser?.close();server.close()}