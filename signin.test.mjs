import {once} from 'node:events'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
process.env.FITBUDDY_TEST='1'
const {server}=await import('./server.mjs')
if(!server.listening)await once(server,'listening')
let browser,row,verified=false,changed=false
const email='mock@example.org',pw='Sample Password 132',phrase='Test local phrase 874'
const token={user:{email,id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'},access_token:'token',refresh_token:'refresh',expires_in:3600}
async function device(){
 const p=await (await browser.newContext({serviceWorkers:'block',viewport:{width:360,height:780}})).newPage()
 p.setDefaultTimeout(14000)
 p.on('pageerror',console.error)
 await p.route('https://*.supabase.co/**',r=>{
  const req=r.request(),path=new URL(req.url()).pathname
  const reply=json=>r.fulfill({json})
  if(path.endsWith('/signup')||path.endsWith('/recover'))return reply({})
  if(path.endsWith('/verify')){verified=req.postDataJSON().token==='123456';return reply(token)}
  if(path.endsWith('/user')){changed=verified&&req.method()==='PUT';return reply({})}
  if(path.startsWith('/auth/'))return reply(token)
  assert.equal(req.headers().authorization,'Bearer token')
  if(req.method()!=='GET')row=req.postDataJSON()
  return reply(row?[row]:[])
 })
 await p.goto('http://127.0.0.1:'+server.address().port)
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const fill=(name,s)=>p.locator('[name="'+name+'"]').fill(s)
 async function login(password=pw){
  await fill('email',email)
  await fill('password',password)
  await click('Sign in')
 }
 async function unlock(value){
  await fill('phrase',value)
  await click('Unlock journal')
 }
 return {p,click,fill,login,unlock}
}
try{
 browser=await chromium.launch({channel:'chrome'})
 const a=await device()
 await a.click('Create account')
 await a.fill('email',email);await a.fill('password',pw);await a.fill('confirm',pw)
 await a.click('Create account')
 await a.p.getByText(/Check your email for a confirmation/).waitFor()
 await a.login()

 await a.p.getByLabel('First name').fill('CloudTest')
 await a.click('Get started')
 await a.click('Settings')
 await a.p.locator('.cloud summary').click()
 await a.p.getByText(/Synced at/).waitFor()
 assert.ok(row.payload&&!row.payload.includes('CloudTest'))
 const version=row.version
 const b=await device()
 await b.login()

 await b.p.getByText(/Today, CloudTest/).waitFor()
 assert.equal(version,row.version)
 await b.p.reload()
 await b.p.locator('.ring').waitFor()
 await b.click('Settings');await b.click('Sign out')
 await b.p.reload()
 await b.p.getByRole('button',{name:'Sign in',exact:true}).waitFor()
 await b.click('Forgot password?')
 await b.fill('email',email);await b.click('Send reset code')
 await b.fill('code','123456')
 await b.fill('password',pw+'2');await b.fill('confirm',pw+'2')
 await b.click('Reset password')
 await b.p.getByText(/Password changed/).waitFor()
 assert.ok(changed)
 await b.login(pw+'2')
 await b.unlock(pw)
 await b.p.locator('.ring').waitFor()
 const ctx=b.p.context(),url=b.p.url()
 await b.p.close()
 const fresh=await ctx.newPage()
 await fresh.route('https://*.supabase.co/**',route=>route.abort())
 await fresh.goto(url)
 await fresh.locator('.ring').waitFor({timeout:8000})
 console.log('PASS: simulated signup, automatic upload and new-device restore, persistent login, reset and rekey')
}finally{await browser?.close();server.close()}

