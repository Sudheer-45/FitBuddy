import { Webhook } from "npm:standardwebhooks@1.0.0"

const site = "https://fitbuddy-daily-log.pages.dev/"
const project = "https://ynhnislfyucomfmwklib.supabase.co"
const error = (status: number) => Response.json({
  error: { http_code: status, message: "FitBuddy could not send the confirmation email." }
}, { status })

export async function handle(req: Request) {
  if (req.method !== "POST") return error(405)
  const secret = Deno.env.get("FITBUDDY_EMAIL_HOOK_SECRET")
  const key = Deno.env.get("FITBUDDY_BREVO_KEY")
  const sender = Deno.env.get("FITBUDDY_EMAIL_FROM")
  if (!secret || !key || !sender) return error(503)
  let event
  try {
    const hook = new Webhook(secret.replace(/^v1,whsec_/, ""))
    event = hook.verify(await req.text(), Object.fromEntries(req.headers)) as {
      user: {email:string}, email_data:{email_action_type:string,token_hash:string,token?:string}
    }
  } catch { return error(401) }
  const action = event?.email_data?.email_action_type
  const hash = event?.email_data?.token_hash
  const email = event?.user?.email
  const recovery=action==="recovery"
  const code=event?.email_data?.token??""
  if (!email || (recovery ? !/^[0-9]{6,10}$/.test(code) : action!=="signup"||!hash)) return error(400)
  const url = new URL("/auth/v1/verify", project)
  url.search = new URLSearchParams({token:hash,type:"signup",redirect_to:site}).toString()
  const link = url.href.replaceAll("&","&amp;")
  const subject = "Confirm your FitBuddy email"
  const body = {
    sender: {email:sender,name:"FitBuddy"}, to:[{email}], subject,
    textContent: "Confirm your FitBuddy cloud account by opening this link:\n"+url.href+"\nReturn to FitBuddy and sign in.\nIf you did not sign up, ignore this message.",
    htmlContent: '<main style="font:16px Arial;color:#153f36;padding:24px"><h1>FitBuddy</h1><p>Confirm your email to finish setting up your cloud account.</p><p><a style="display:inline-block;background:#153f36;color:white;padding:14px 20px;border-radius:10px" href="'+link+'">Confirm email</a></p><p>Return to FitBuddy and sign in with your cloud password.</p><p>If you did not sign up, ignore this message.</p></main>'
  }
  if(recovery){
    body.subject="FitBuddy password reset"
    body.textContent="Enter this code in FitBuddy to reset your password: "+code+". Never share this code. Ignore this email if you did not request it."
    body.htmlContent='<main style="color:#153f36;font:16px Arial"><h1>Reset your FitBuddy password</h1><p>Enter this code in the app.</p><h2>'+code+'</h2><p>Never share this code. Ignore this email if you did not request it.</p></main>'
  }
  const payload=JSON.stringify({...body,headers:{idempotencyKey:crypto.randomUUID()}})
  for(let attempt=0;attempt<2;attempt++)try {
    const result = await fetch("https://api.brevo.com/v3/smtp/email",{
      method:"POST",redirect:"error",signal:AbortSignal.timeout(1900),
      headers:{"Content-Type":"application/json","api-key":key,accept:"application/json"},
      body:payload
    })
    console.info("FitBuddy delivery status",result.status)
    await result.body?.cancel()
    if(result.status>=500&&!attempt)continue
    return result.ok ? Response.json({}) : error(502)
  } catch (err) {
    console.error("FitBuddy delivery unavailable",attempt,err instanceof Error?err.name:"network")
  }
  return error(503)
}
Deno.serve(handle)

