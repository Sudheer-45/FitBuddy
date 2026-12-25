import {once} from 'node:events'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
process.env.FITBUDDY_TEST='1'
const {server}=await import('./server.mjs')
if(!server.listening)await once(server,'listening')
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:360,height:800}})
 p.setDefaultTimeout(10000)
 const url='http://127.0.0.1:'+server.address().port
 await p.goto(url)
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 await click('More options');await click('Offline profile')
 const fill=(name,value)=>p.locator('[name="'+name+'"]').fill(value)
 const pw='Local test password 234'
 async function credentials(id,password=pw){
  await fill('email',id+'@example.org')
  await fill('password',password)
 }
 async function create(id,name){
  await click('Create account')
  await credentials(id)
  await fill('confirm',pw)
  const code=await p.locator('code').innerText()
  await p.getByLabel('I saved').check()
  await click('Create account')
  await p.getByLabel('First name').fill(name)
  await click('Get started')
  await p.locator('.ring').waitFor()
  return code
 }
 async function logout(){
  await click('Settings')
  await click('Sign out');await click('More options');await click('Offline profile')
  await p.locator('.access').waitFor()
 }
 const code=await create('one','PrivateOne')
 await click('Log Water')
 await p.getByLabel('Total').fill('777')
 await click('Save')
 await p.getByRole('dialog').waitFor({state:'hidden'})
 await logout()
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
 await p.context().setOffline(true)
 await create('two','PrivateTwo')
 assert.doesNotMatch(await p.locator('body').innerText(),/PrivateOne|777/)
 await logout()
 await credentials('one','wrong password 123')
 await click('Sign in')
 await p.getByRole('alert').waitFor()
 await click('Forgot password?')
 const replacement='Different password 456'
 await credentials('one',replacement)
 await fill('confirm',replacement)
 await fill('code',code)
 await click('Reset password')
 await p.locator('.ring').waitFor()
 assert.match(await p.locator('body').innerText(),/777/)
 await p.reload()
 await p.locator('.ring').waitFor();await logout()
 await credentials('one')
 await click('Sign in')
 await p.getByRole('alert').waitFor()
 await credentials('ONE',replacement)
 await click('Sign in')
 await p.locator('.ring').waitFor()
 assert.match(await p.locator('body').innerText(),/PrivateOne/)
 const records=await p.evaluate(()=>new Promise(resolve=>{
  const r=indexedDB.open('fitbuddy')
  r.onsuccess=()=>{
   const all=r.result.transaction('journal').objectStore('journal').getAll()
   all.onsuccess=()=>resolve(all.result.filter(row=>row.content).map(row=>[row.content.data.byteLength,JSON.stringify(row)]))
  }
 }))
 assert.equal(records.length,2)
 for(const [size,row] of records){assert.ok(size>0);assert.doesNotMatch(row,/PrivateOne|PrivateTwo|example.org|Local test/)}
 console.log('PASS: isolated accounts, offline recovery, reload lock, changed password and encrypted journals')
 await logout()
 await p.evaluate(()=>new Promise(resolve=>{
  const r=indexedDB.open('fitbuddy')
  r.onsuccess=()=>{
   const tx=r.result.transaction('journal','readwrite')
   tx.objectStore('journal').put({version:1,name:'LegacyOwner',entries:[],water:2000,goal:2000,ai:false},'book')
   tx.oncomplete=()=>resolve(true)
  }
 }))
 await p.reload()
 await click('More options');await click('Offline profile')
 await click('Create account')
 await credentials('legacy')
 await fill('confirm',pw)
 await p.getByLabel('I saved').check()
 await p.getByLabel('Move my existing').check()
 p.once('dialog',d=>d.accept())
 await click('Create account')
 await p.locator('.ring').waitFor()
 assert.match(await p.locator('body').innerText(),/LegacyOwner/)
 await logout()
 await p.reload()
 await click('More options');await click('Offline profile')
 await click('Create account')
 await p.getByLabel('I saved').waitFor()
 assert.equal(await p.getByLabel('Move my existing').count(),0)
 console.log('PASS: opt-in legacy migration')
}finally{await browser?.close();server.close()}

