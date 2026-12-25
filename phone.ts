type Phone={
 bind:(id:string)=>void, logout:()=>void, walk:()=>void, stop:()=>void, status:()=>string, clear:()=>void,
 tasks:(json:string)=>void,notifications:()=>void,download:(name:string,base64:string)=>void
}
declare global {interface Window {FitBuddyPhone?:Phone}}
export const phone=location.origin==='https://appassets.androidplatform.net'?window.FitBuddyPhone:undefined
export async function downloadFile(a:HTMLAnchorElement){
  if(!phone)return a.click()
  const reader=new FileReader()
  reader.onload=()=>phone.download(a.download,String(reader.result).split(',')[1])
  reader.readAsDataURL(await (await fetch(a.href)).blob())
}

