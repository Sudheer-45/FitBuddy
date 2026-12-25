import {once} from 'node:events'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
process.env.FITBUDDY_TEST='1'
const {server}=await import('./server.mjs')
if(!server.listening)await once(server,'listening')
let browser,row
const owner='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const email='test@example.org'
const url='https://mock.supabase.co'
async function device(name){
 const p=await browser.newPage({serviceWorkers:'block',viewport:{width:375,height:800}})
 p.setDefaultTimeout(15000)
 p.on('dialog',d=>d.accept())
 p.on('pageerror',console.error)
 await p.route('**/cloud.json',r=>r.fulfill({json:{url,publishableKey:'sb_publishable_example'}}))
 await p.route(url+'/**',r=>{
  const q=r.request(),u=new URL(q.url())
  const reply=json=>r.fulfill({json})
  if(u.pathname==='/auth/v1/signup')return r.fulfill({status:500,json:{message:'Error sending confirmation email'}})
  if(u.pathname.startsWith('/auth/'))return reply({user:{id:owner,email},access_token:'token',refresh_token:'refresh',expires_in:3600})
  assert.equal(q.headers().authorization,'Bearer token')
  if(q.method()==='GET')return reply(row?[row]:[])
  if(q.method()==='PATCH'&&u.searchParams.get('version')!=='eq.'+row.version)return reply([])
  if(q.method()==='POST')assert.equal(q.postDataJSON().owner,owner)
  row={...row,...q.postDataJSON()}
  return reply([row])
 })
 await p.goto('http://127.0.0.1:'+server.address().port)
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 await click('More options');await click('Offline profile')
 await click('Create account')
 await p.locator('[name=email]').fill(email)
 for(const field of ['password','confirm'])await p.locator('[name='+field+']').fill('Example password 12')
 await p.getByLabel('I saved').check()
 await click('Create account')
 await p.getByLabel('First name').fill(name)
 await click('Get started')
 async function settings(){
  await click('Settings')
  await p.locator('.cloud summary').click()
 }
 await settings()
 async function connect(phrase){
  await p.getByLabel('Cloud password').fill('Cloud test password')
  await p.getByLabel('Sync passphrase').fill(phrase)
  await click('Connect & sync')
 }
 async function water(value){
  await click('Log Water')
  await p.getByLabel('Total').fill(value)
  await click('Save')
  await p.getByRole('dialog').waitFor({state:'hidden'})
 }
 return {p,click,connect,settings,water}
}
try{
 browser=await chromium.launch({channel:'chrome'})
 const a=await device('OriginalName')
 await a.p.getByLabel('Cloud password').fill('Cloud test password')
 await a.click('Create cloud account')
 await a.p.getByText(/Cloud signup failed on the server/).waitFor()
 const phrase='Test sync phrase 123'
 await a.connect(phrase)
 await a.p.getByText(/Synced at/).waitFor()
 assert.ok(!row.payload.includes('OriginalName'))
 const first=row.version
 const b=await device('SecondDevice')
 await b.connect('Incorrect passphrase')
 await b.p.getByText(/Cannot unlock cloud/).waitFor()
 assert.equal(row.version,first)
 await b.click('Disconnect')
 await b.connect(phrase)
 await b.click('Use cloud copy')
 await b.p.getByText(/OriginalName/).first().waitFor()
 await b.p.context().setOffline(true)
 await b.water('317')
 await a.click('Cancel')
 await a.water('411')
 await a.settings()
 await a.p.getByText(/Synced at/).waitFor()
 await a.click('Sync now')
 await a.p.getByText(/Synced at/).waitFor()
 assert.notEqual(row.version,first)
 const second=row.version
 await b.p.context().setOffline(false)
 await b.settings()
 await b.p.getByText(/Different journals/).waitFor()
 assert.equal(row.version,second)
 await b.click('Keep this device')
 await b.p.getByText(/Synced at/).waitFor()
 await a.click('Sync now')
 await a.click('Use cloud copy')
 await a.p.getByText('317',{exact:true}).waitFor()
 console.log('PASS: simulated cloud, two browsers, wrong passphrase, offline conflict, both resolution paths')
}finally{await browser?.close();server.close()}

