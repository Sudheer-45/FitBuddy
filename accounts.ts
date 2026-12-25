import {database,empty,validate,type Book} from './data'

const enc=new TextEncoder()
const random=(size:number)=>crypto.getRandomValues(new Uint8Array(size))
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
type Box={iv:Uint8Array,data:ArrayBuffer}
type Base={id:string,version:string}
type Row={revision:number,salt:Uint8Array,password:Box,recovery:Box,content:Box,base?:Base,dirty?:boolean,secret?:Box}
export type Session={email:string,deviceId?:string,book:Book,save:(b:Book)=>Promise<void>,
 keep?:(refresh?:string)=>Promise<void>,rotate?:(refresh:string)=>Promise<void>,refresh?:string,cloud?:boolean,phrase?:string,client?:Awaited<ReturnType<typeof import('./cloudApi').connect>>,
 reconnect?:()=>Promise<Session['client']>,
 snapshot?:()=>{revision:number,book:Book,dirty:boolean,base?:Base},
 accept?:(revision:number,base:Base,incoming?:Book)=>Promise<void>}
export async function key(secret:string,salt:Uint8Array){
 const base=await crypto.subtle.importKey('raw',enc.encode(secret),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,
 {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
const contentKey=(raw:ArrayBuffer)=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
export async function seal(k:CryptoKey,id:string,value:ArrayBuffer){
 const iv=random(12)
 return {iv,data:await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},k,value)}
}
export function unseal(k:CryptoKey,id:string,box:Box){
 return crypto.subtle.decrypt({name:'AES-GCM',iv:box.iv,additionalData:enc.encode(id)},k,box.data)
}
async function read(id:string){
 const db=await database
 return new Promise<any>((resolve,reject)=>{
  const r=db.transaction('journal').objectStore('journal').get(id)
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
 })
}
// Check versions and retire the old unprotected journal in the same transaction.
async function commit(id:string,row:Row,legacy?:Book){
 const db=await database
 return new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('journal','readwrite'),store=tx.objectStore('journal')
  const old=store.get(id)
  old.onsuccess=()=>{
   if((old.result?.revision??0)!==row.revision-1){tx.abort();return}
   if(legacy){
    const prior=store.get('book')
    prior.onsuccess=()=>{
     if(JSON.stringify(prior.result)!==JSON.stringify(legacy)){tx.abort();return}
     store.delete('book')
    }
   }
   store.put(row,id)
  }
  tx.oncomplete=()=>resolve()
  tx.onabort=()=>reject(Error('Storage changed or unavailable. Reload and try again.'))
 })
}
export const legacyAvailable=async()=>!!(await read('book'))
export const recoveryCode=()=>hex(random(20)).match(/.{8}/g)!.join('-')
async function accountId(email:string,cloud:boolean){
 return 'account:'+hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode((cloud?'cloud:':'')+email))))
}
export async function cached(email:string){return !!(await read(await accountId(email,true)))}
export async function authenticate(mode:'create'|'login'|'reset',address:string,password:string,code:string,migrate:boolean,cloud=false,seed?:{base:Base,book:Book},saved?:Saved):Promise<Session>{
 const email=address.trim().toLowerCase()
 if(!email||(!saved&&password.length<12))throw Error('Use an email and at least 12 password characters.')
 const id=await accountId(email,cloud)
 let row:Row=await read(id)
 let book=empty,k:CryptoKey
 if(mode==='create'){
  if(row)throw Error('Account already exists here. Sign in instead.')
  const legacy=migrate?validate(await read('book')):undefined
  book=seed?.book??legacy??empty
  const salt=random(16),raw=random(32).buffer
  k=await contentKey(raw)
  row={revision:1,salt,password:await seal(await key(password,salt),id+'p',raw),
   recovery:await seal(await key(code,salt),id+'r',raw),
   content:await seal(k,id,enc.encode(JSON.stringify(book)).buffer)}
  if(cloud){
   row.secret=await seal(k,id+'s',enc.encode(code).buffer)
   row.base=seed?.base
  }
  await commit(id,row,legacy)
 }else{
  const reset=mode==='reset'
  const unlock=saved?null:await key(reset?(cloud?code:code.trim().toLowerCase()):password,row?.salt??random(16))
  let raw:ArrayBuffer
  try{
   raw=saved?new ArrayBuffer(0):await unseal(unlock!,id+(reset?'r':'p'),reset?row.recovery:row.password)
   k=saved?.key??await contentKey(raw)
   book=JSON.parse(new TextDecoder().decode(await unseal(k,id,row.content)))
   if(book.name)validate(book)
  }catch{throw Error(cloud?'Cannot unlock this device. Check your password or sync passphrase.':'Check your device email and '+(reset?'recovery code.':'password.')+'')}
  if(reset){
   row={...row,revision:row.revision+1,password:await seal(await key(password,row.salt),id+'p',raw)}
   await commit(id,row)
  }
 }
 const phrase=row.secret?new TextDecoder().decode(await unseal(k,id+'s',row.secret)):undefined
 const ticket=saved?.ticket??crypto.randomUUID()
 const storeLogin=async(refresh:string|undefined,rotate=false)=>{
  const box=await seal(k,'remember:'+ticket,enc.encode(JSON.stringify({email,cloud,refresh})).buffer)
  await writeLogin({ticket,key:k,box},rotate)
 }
 return {email,book,cloud,phrase,keep:storeLogin,rotate:r=>storeLogin(r,true),deviceId:id.slice(8),
 snapshot:()=>({revision:row.revision,book,dirty:!!row.dirty,base:row.base}),
 async accept(revision,base,incoming){
  const current=row
  if(current.revision!==revision)throw Error('Local records changed. Sync again.')
  const content=incoming?await seal(k,id,enc.encode(JSON.stringify(validate(incoming))).buffer):current.content
  const updated={...current,content,revision:revision+1,base,dirty:false}
  await commit(id,updated)
  row=updated
  if(incoming)book=incoming
 },
 async save(next){
  const current=row
  const content=await seal(k,id,enc.encode(JSON.stringify(validate(next))).buffer)
  const updated={...current,content,revision:current.revision+1,dirty:true}
  await commit(id,updated)
  row=updated
  book=next
 }}
}
const guestKey='fitbuddy-guest'
export function guest(start=false):Session|null{
 const value=sessionStorage.getItem(guestKey)
 if(!start&&!value)return null
 const book=start?empty:JSON.parse(value!)
 if(start)sessionStorage.setItem(guestKey,JSON.stringify(book))
 return {email:'',book,async save(next){sessionStorage.setItem(guestKey,JSON.stringify(validate(next)))}}
}
export function endGuest(){sessionStorage.removeItem(guestKey)}


type Saved={ticket:string,key:CryptoKey,box:Box}
const loginKey='active-session'
async function writeLogin(value?:Saved,rotate=false){
 const db=await database
 return new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('journal','readwrite'),store=tx.objectStore('journal')
  if(!value)store.delete(loginKey)
  else if(!rotate)store.put(value,loginKey)
  else {
   const r=store.get(loginKey)
   r.onsuccess=()=>{if(r.result?.ticket===value.ticket)store.put(value,loginKey)}
  }
  tx.oncomplete=()=>resolve()
  tx.onabort=()=>reject(Error('Could not update sign-in on this device.'))
 })
}
export const forget=()=>writeLogin()
export async function restore(){
 const saved:Saved=await read(loginKey)
 if(!saved)return null
 const {email,cloud,refresh}=JSON.parse(new TextDecoder().decode(await unseal(saved.key,'remember:'+saved.ticket,saved.box)))
 const session=await authenticate('login',email,'','',false,cloud,undefined,saved)
 session.refresh=refresh
 return session
}
