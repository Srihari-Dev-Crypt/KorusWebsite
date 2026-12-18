import {getCloudflareContext} from '@opennextjs/cloudflare'
import {limitedBody,BodyLimitError} from '@/lib/security/request'
import {sendSocietyMail} from '@/lib/society-mail'

export async function POST(req: Request) {
  const fail = (status:number) => Response.json({ok:false},{status})
  if (req.headers.get('origin') !== new URL(req.url).origin ||
      req.headers.get('content-type') !== 'application/json') return fail(403)
  try {
    if (process.env.NODE_ENV === 'production') {
      const env = getCloudflareContext().env as unknown as {
        ACCOUNT_RATE: {limit(input:{key:string}):Promise<{success:boolean}>}
      }
      const key = 'complaint:'+(req.headers.get('cf-connecting-ip') || 'unknown')
      if (!(await env.ACCOUNT_RATE.limit({key})).success) return fail(429)
    }
    const raw = await limitedBody(req,16384)
    const {message,email,id} = JSON.parse(await raw.text()) || {}
    if (typeof message!=='string' || !message.trim() || message.length>3000 ||
        typeof email!=='string' || email.length>254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
        typeof id!=='string' || !/^[a-f0-9-]{36}$/.test(id)) return fail(400)
    const ok = await sendSocietyMail('complaint-'+id,'KORUS | Member complaint',
      'Public website submission · contact unverified\nContact: '+(email || 'Not provided')+'\n\n'+message.trim())
    return ok ? Response.json({ok:true}) : fail(503)
  } catch (e) {
    return fail(e instanceof BodyLimitError ? 413 : e instanceof SyntaxError ? 400 : 503)
  }
}
