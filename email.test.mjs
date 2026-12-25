import {transform} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const src=readFileSync('supabase/functions/fitbuddy-email/index.ts','utf8')
const {code}=await transform(src.replace(/^import .*standardwebhooks.*$/m,'').replace('Deno.serve(handle)','').replace('export async','async'),{loader:'ts'})
let calls=0,status=201
class MockWebhook {
 verify(text,headers){
  if(headers.test!=='trusted')throw Error()
  return JSON.parse(text)
 }
}
const mocked=async(url,opts)=>{
 calls++
 if(calls===4)throw new TypeError("temporary network failure")
 assert.equal(url,'https://api.brevo.com/v3/smtp/email')
 const data=JSON.parse(opts.body)
 assert.equal(data.to[0].email,'test@example.org')
 if(data.subject.includes('reset'))assert.match(data.textContent,/123456/)
 else assert.match(data.textContent,/auth\/v1\/verify\?token=sample&type=signup/)
 assert.ok(!data.textContent.includes('evil.example'))
 return new Response('{}',{status})
}
const handler=new Function('Webhook','Deno','fetch',code+';return handle')(MockWebhook,{env:{get:()=> 'mock'}},mocked)
const send=(type,test)=>handler(new Request('https://example.org',{method:'POST',headers:{test},body:JSON.stringify({user:{email:'test@example.org'},email_data:{email_action_type:type,token_hash:'sample',redirect_to:'https://evil.example'}})}))
assert.equal((await send('signup','invalid')).status,401)
assert.equal((await send('recovery','trusted')).status,400)
assert.equal(calls,0)
assert.equal((await send('signup','trusted')).status,200)
status=403
assert.equal((await send('signup','trusted')).status,502)
assert.equal(calls,2)
status=201
assert.equal((await handler(new Request('https://example.org',{method:'POST',headers:{test:'trusted'},body:JSON.stringify({user:{email:'test@example.org'},email_data:{email_action_type:'recovery',token:'123456'}})}))).status,200)
assert.equal((await send('signup','trusted')).status,200)
assert.equal(calls,5)
console.log('PASS: mocked signup hook, rejected requests, fixed redirect, provider failure')

