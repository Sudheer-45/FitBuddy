import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:360,height:760}})
 p.setDefaultTimeout(10000)
 p.on('pageerror',console.error)
 await p.route('https://appassets.androidplatform.net/**',r=>r.fulfill({path:'dist/'+new URL(r.request().url()).pathname.slice(1)}))
 await p.addInitScript(()=>{
  window.calls=[]
  const today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
  let state='0||0'
  window.FitBuddyPhone={
   bind:id=>window.calls.push(id.length),
   tasks:list=>window.calls.push(JSON.parse(list)),
   walk(){state='1|'+today+'|32'},
   stop(){state='0|'+today+'|32'},
   clear(){state='0||0'},
   status:()=>state,
   logout:()=>window.calls.push('logout'),
   notifications:()=>window.calls.push('permissions')
  }
 })
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 await p.goto('https://appassets.androidplatform.net/index.html')
 await click('More options');await click('Offline profile')
 await click('Create account')
 await p.locator('[name=email]').fill('test@example.org')
 for(const n of ['password','confirm'])await p.locator('[name='+n+']').fill('LocalTestAccount123')
 await p.getByLabel('I saved').check()
 await click('Create account')
 await p.getByLabel('First name').fill('Test')
 await click('Get started')
 await p.locator('.routineHead').click()
 await click('Start walk')
 await p.getByText(/Stop walk · 32/).click()
 await p.getByText(/Save 32 steps/).click()
 await p.getByText('Walk saved.').waitFor()
 await click('To-do')
 await click('Enable Android reminders')
 await p.getByLabel('Task',{exact:true}).fill('Private task')
 await p.getByLabel('Remind me (optional)').fill('2035-01-02T09:00')
 await click('Add task')
 await click('Done')
 await click('Settings')
 await click('Sign out')
 const calls=await p.evaluate(()=>window.calls)
 assert.ok(calls.includes(64)&&calls.includes('permissions')&&calls.includes('logout'))
 assert.ok(calls.some(c=>Array.isArray(c)&&Number.isInteger(c[0])))
 assert.deepEqual(calls.filter(Array.isArray).at(-1),[])
 assert.ok(!JSON.stringify(calls).includes('Private task'))
 console.log('PASS: simulated Android bridge, walk, private reminders, completion and logout')
}finally{await browser.close()}

