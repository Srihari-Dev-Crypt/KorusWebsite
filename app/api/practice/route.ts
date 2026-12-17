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

function response(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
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
    let p: Record<string, string> = {};
    if (req.method === "POST" && !job) {
      if (
        req.headers.get("origin") !== url.origin ||
        req.headers.get("content-type") !== "application/json"
      )
        return response({}, 403);
      const raw = await req.text();
      if (raw.length > 65536) return response({}, 413);
      p = JSON.parse(raw);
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
      const {data,error}=await db.rpc('practice_store',{capability})
      if(error||!data?.payload?.leads.some((lead:State['leads'][number])=>listedLead(lead)&&lead.email===p.email&&(lead.passwordReady||Number(lead.temporaryUntil)>Date.now())))return response(null,403)
      const auth=await createClient()
      const signed=await auth.auth.signInWithPassword({email:p.email,password:p.password})
      if(signed.error||!signed.data.user||!data.payload.leads.some((lead:State['leads'][number])=>lead.email===p.email&&lead.id===signed.data.user?.id&&listedLead(lead))){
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
      if (!valid.data || admin.error || (!admin.data && !institutional(user.email)))
        return response({ error: "Practice access unavailable" }, 403);
      a = { id: user.id, email: user.email, admin: !!admin.data };
    }
    let changed=false
    for (let attempt = 0; attempt < 6; attempt++) {
      const { data, error } = await db.rpc('practice_store',{capability});
      if (error) throw error;
      const s: State = data.payload ?? empty();
      const me = s.leads.find((x) => x.id === a.id);
      if(!job && !a.admin && (!listedLead(me)||me?.email!==a.email))
        return response(
          { error: "Contact an administrator to verify your changed email." },
          403,
        );
      if(req.method==='GET'&&url.searchParams.has('access'))return response(!a.admin&&listedLead(me)&&me?.passwordReady===true)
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
      return response(job ? { ok: true } : view(s, a, now));
    }
    return response({ error: "Schedule changed. Try again." }, 409);
  } catch (e) {
    return e instanceof Invalid
      ? response({ error: e.message }, 409)
      : response({ error: "Practice service unavailable. Please retry." }, 503);
  }
}
export { handle as GET, handle as POST };
