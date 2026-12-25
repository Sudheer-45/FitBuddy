import http from 'node:http'
import fs from 'node:fs'
import {execFile} from 'node:child_process'
const url='http://127.0.0.1:4173'
const launch=process.argv.includes('--open')
async function verify(){
 const response=await fetch(url,{signal:AbortSignal.timeout(3000)})
 if(!response.ok||!(await response.text()).includes('<title>FitBuddy</title>'))throw Error('FitBuddy is not responding at '+url)
}
function openApp(){
 console.log('FitBuddy is ready at '+url)
 execFile('explorer.exe',[url],()=>{})
}
const types={js:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'}
export const server=http.createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^[\w-]+\.\w+$/.test(file)||!fs.existsSync('dist/'+file))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':file.endsWith('.json')?'application/json':types[file.split('.')[1]]||'application/octet-stream','Cache-Control':'no-cache'})
 res.end(fs.readFileSync('dist/'+file))
}).listen(process.env.FITBUDDY_TEST==='1'?0:4173,'127.0.0.1',async()=>{
 if(process.env.FITBUDDY_TEST==='1')return
 if(process.argv.includes('--check')){
  try{await verify();console.log('FitBuddy check passed')}finally{server.close()}
 }else if(launch){
  console.log('Keep this window open while using FitBuddy. Press Ctrl+C to stop.')
  openApp()
 }else console.log(url)
})
if(launch)server.on('error',async error=>{
 if(error.code!=='EADDRINUSE')throw error
 try{await verify();openApp()}catch{
  console.error('Another app is using port 4173. Close it and try again.')
  process.exitCode=1
 }
})
