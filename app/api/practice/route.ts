import { NextRequest,NextResponse } from "next/server";
import { createClient as service } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { supabaseUrl,supabaseKey } from "@/lib/supabase/config";
import {
  type Actor,
  type State,
  empty,
  apply,
  ist,
  dateOf,
  midnight,
  tick,
  view,
  matches,
  Invalid,
  institutional,listedLead,
} from "@/lib/practice";

import {society,sendSocietyMail} from "@/lib/society-mail"
import {crews,rooms,label} from "@/lib/practice"
const presidentId = 'dfcd2d27-87ef-48dc-adb7-00753c180fe6'
const controlEmail = 'bibek.bhadra22@gmail.com'
function allowedLead(lead: State['leads'][number] | undefined) {
  return listedLead(lead) || (lead?.status === 'Approved' && lead.email === controlEmail &&
    lead.roll === 'control' && lead.crew === -1)
}

function response(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
import {limitedBody,BodyLimitError} from '@/lib/security/request'
import {getCloudflareContext} from '@opennextjs/cloudflare'

type Limit={limit(input:{key:string}):Promise<{success:boolean}>}
async function allowed(req:NextRequest,email?:string){
  const env=getCloudflareContext().env as unknown as Record<'PRACTICE_RATE'|'LOGIN_RATE'|'ACCOUNT_RATE',Limit>
  const key=req.headers.get('cf-connecting-ip')||'unknown'
  if(!email)return (await env.PRACTICE_RATE.limit({key})).success
  if(!(await env.LOGIN_RATE.limit({key})).success)return false
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email))
  return (await env.ACCOUNT_RATE.limit({key:Array.from(new Uint8Array(digest)).join('-')})).success
}
function blocked(){
  console.warn('Practice request throttled')
  return Response.json({error:'Too many requests. Retry in one minute.'},{status:429,headers:{'Retry-After':'60','Cache-Control':'no-store'}})
}
async function handle(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const now = ist();
    const job =
      req.method === "POST" &&
      process.env.PRACTICE_JOB_SECRET &&
      req.headers.get("authorization") ===
        "Bearer " + process.env.PRACTICE_JOB_SECRET;
    const protect=!job&&process.env.NODE_ENV==='production'&&!!process.env.PRACTICE_STORE_KEY
    if(protect&&!await allowed(req))return blocked()
    let p: Record<string, string> = {};
    if (req.method === "POST" && !job) {
      if (
        req.headers.get("origin") !== url.origin ||
        req.headers.get("content-type") !== "application/json"
      )
        return response({}, 403);
      if(!req.body)return response({},400)
      const raw=await limitedBody(req,65536)
      try { p=JSON.parse(await raw.text()) } catch { return response({},400) }
      if (
        !p ||
        !Object.hasOwn(p, "action") ||
        Object.values(p).some((v) => typeof v !== "string")
      )
        return response({}, 400);
    }
    let a: Actor = { id: "", email: "", admin: false };
    if(process.env.NODE_ENV==='development'){
      if(!['localhost','127.0.0.1'].includes(url.hostname))return response(null,403)
      const {localHub,localAccess}=await import('@/lib/practice-local')
      const cookie=req.cookies.get('practice_lead')?.value||''
      if(req.method==='GET'&&url.searchParams.has('access'))return response(localAccess(cookie))
      let admin:Actor|undefined
      if(!cookie&&!p.action?.match(/^(login|logout|change)$/)&&req.cookies.getAll().some(c=>c.name.startsWith('sb-'))){
        const auth=await createClient()
        const {data:{user}}=await auth.auth.getUser()
        if(user?.email&&(await auth.rpc('is_admin')).data)admin={id:user.id,email:user.email,admin:true}
      }
      const {data,session}=localHub(p,cookie,admin)
      const result=NextResponse.json(data,{headers:{'Cache-Control':'private, no-store'}})
      if(session!==undefined||cookie&&!data)result.cookies.set('practice_lead',session||'',{
        httpOnly:true,sameSite:'strict',secure:url.protocol==='https:',path:'/api/practice',maxAge:session?28800:0
      })
      return result
    }
    const capability=process.env.PRACTICE_STORE_KEY
    if(!capability || (req.method==='GET' && !req.cookies.getAll().some(c=>c.name.startsWith('sb-')))){
      if(req.method==='GET')return response(url.searchParams.has('access')?false:null)
      return response(null,403)
    }
    const db=service(supabaseUrl,supabaseKey,{auth:{persistSession:false,autoRefreshToken:false}})
    if(!job&&p.action==='login'){
      p.email=p.email?.trim().toLowerCase()
      if(!p.email||p.email.length>254||(!institutional(p.email)&&p.email!==controlEmail&&p.email!==society)||!p.password||p.password.length>128)return response(null,403)
      if(protect&&!await allowed(req,p.email))return blocked()
      const secret=process.env.TURNSTILE_SECRET_KEY
      if(secret||process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY){
        if(!secret||!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)return response({error:'Sign-in configuration unavailable'},503)
        if(!p.token||p.token.length>2048)return response({error:'Complete the security check.'},400)
        const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
          method:'POST',body:new URLSearchParams({secret,response:p.token}),signal:AbortSignal.timeout(6000)
        })
        const result=await check.json() as {success:boolean,hostname:string,action:string}
        if(!check.ok||!result.success||result.hostname!==url.hostname||result.action!=='practice')return response({error:'Security check failed. Refresh and retry.'},400)
      }
      const {data,error}=await db.rpc('practice_store',{capability})
      if(error||!data?.payload||p.email!==society&&!data.payload.leads.some((lead:State['leads'][number])=>allowedLead(lead)&&lead.email===p.email&&(lead.passwordReady||Number(lead.temporaryUntil)>Date.now())))return response(null,403)
      const auth=await createClient()
      const signed=await auth.auth.signInWithPassword({email:p.email,password:p.password})
      if(signed.error||!signed.data.user||(p.email===society ? signed.data.user.id!==presidentId : !data.payload.leads.some((lead:State['leads'][number])=>lead.email===p.email&&lead.id===signed.data.user?.id&&allowedLead(lead)))){
        if(!signed.error)await auth.auth.signOut({scope:'local'})
        return response(null,403)
      }
      return response({reload:true})
    }
    if (!job) {
      const db = await createClient();
      const {
        data: { user },
      } = await db.auth.getUser();
      if (!user?.email_confirmed_at || !user.email) return response(null);
      const [admin, valid] = await Promise.all([
        db.rpc("is_admin"),
        db.rpc("practice_session"),
      ]);
      const reviewer=user.id===presidentId && user.email===society
      if (!valid.data || admin.error || (!admin.data && !reviewer && !institutional(user.email)&&user.email!==controlEmail))
        return response({ error: "Practice access unavailable" }, 403);
      a = { id: user.id, email: user.email, reviewer, admin: !reviewer && !!admin.data, allCrews: user.email===controlEmail };
    }
    let changed=false
    for (let attempt = 0; attempt < 6; attempt++) {
      const { data, error } = await db.rpc('practice_store',{capability});
      if (error) throw error;
      const s: State = data.payload ?? empty();
      const me = s.leads.find((x) => x.id === a.id);
      if(!job && !a.admin && !a.reviewer && (!allowedLead(me)||me?.email!==a.email))
        return response(
          { error: "Contact an administrator to verify your changed email." },
          403,
        );
      if(req.method==='GET'&&url.searchParams.has('access'))return response(a.reviewer||!a.admin&&allowedLead(me)&&me?.passwordReady===true)
      const before = JSON.stringify(s);
      if(!job&&!a.admin&&me&&!me.passwordReady){
        if(!(Number(me.temporaryUntil)>Date.now()))return response(null,403)
        if(p.action!=='change')return response({changeRequired:true})
        if(!p.password||p.password.length<15||p.password.length>128||new Set(p.password.toLowerCase()).size<6||p.password.trim()!==p.password||p.password.toLowerCase().includes(a.email.toLowerCase()))throw new Invalid('Choose a unique 15–128 character passphrase.')
        if(!changed){
          const auth=await createClient()
          const update=await auth.auth.updateUser({password:p.password})
          if(update.error)throw new Invalid('Choose a different password or sign in again.')
          changed=true
        }
        me.passwordReady=true
        delete me.temporaryUntil
      }
      const previousCount = s.slots.length
      tick(s, now);
      if (p.action && !changed) {
        if(p.action==='apply')return response(null,403)
        apply(s,a,p,now,a.admin&&s.leads.some(l=>l.id===p.id&&l.match&&l.email===l.roll+'@kiit.ac.in'));
      }
      // Save generated reminders before delivery, so retries reuse their IDs.
      const saveTick = job && before !== JSON.stringify(s);
      if (job && !saveTick) {
        for (const n of s.notes
          .filter((x) => x.email && !x.sent)
          .slice(0, 20)) {
          if (
            n.reminder &&
            !s.slots.some(
              (b) =>
                b.status === "Confirmed" &&
                b.start > now &&
                n.reminder?.startsWith(b.id + "/" + b.start + "/") &&
                s.leads.some(
                  (l) =>
                    l.id === n.user &&
                    l.status === "Approved" &&
                    l.crew === b.crew,
                ),
            )
          ) {
            n.sent = true;
            continue;
          }
          if (!process.env.RESEND_API_KEY || !process.env.PRACTICE_FROM) break;
          const result = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + process.env.RESEND_API_KEY,
              "Content-Type": "application/json",
              "Idempotency-Key": n.id,
            },
            body: JSON.stringify({
              from: process.env.PRACTICE_FROM,
              to: n.email,
              subject: "KORUS · Practice Hub",
              text: n.message,
            }),
          });
          if (result.ok) n.sent = true;
        }
      }
      if (before !== JSON.stringify(s)) {
        const write=await db.rpc('practice_store',{capability,expected:data.revision,replacement:s})
        if (write.error) throw write.error;
        if (!write.data || saveTick) continue;
      }
      if (!job && !a.admin && p.action === 'book') {
        // Send only after the revision write succeeds. One review link per submission.
        const added = s.slots.slice(previousCount)
        if (added.length) {
          const first = added[0]
          const review = first.status === 'Pending'
          const sent = await sendSocietyMail('booking-'+first.id,
            review ? 'KORUS | Practice booking awaiting approval' : 'KORUS | Practice booking confirmed',
            [crews[first.crew],rooms[first.room]+(first.shared?' (shared)':''),
             ...added.map(b=>dateOf(b.start)+' '+label(b.start)+' – '+label(b.end)+' IST'),
             review ? 'Sign in to approve or reject in Practice Hub.' : 'Automatically confirmed by current settings.',
             url.origin+'/practice/login','', 'Reason supplied by the lead:',first.purpose].join('\n'))
          if (!sent) return response({...view(s,a,now),mailWarning:'Booking saved. Email notification failed. Contact KORUS directly. Do not rebook.'})
        }
      }
      return response(job ? { ok: true } : view(s, a, now));
    }
    return response({ error: "Schedule changed. Try again." }, 409);
  } catch (e) {
    if(e instanceof BodyLimitError)return response({},413)
    if(!(e instanceof Invalid))console.error('Practice service unavailable')
    return e instanceof Invalid
      ? response({ error: e.message }, 409)
      : response({ error: "Practice service unavailable. Please retry." }, 503);
  }
}
export { handle as GET, handle as POST };
