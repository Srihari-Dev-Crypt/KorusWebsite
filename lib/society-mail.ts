import 'server-only'

export const society = 'korus.ksac@gmail.com'

export async function sendSocietyMail(id: string, subject: string, text: string) {
  const key = process.env.KORUS_MAIL_SECRET
  const url = process.env.KORUS_MAIL_URL
  if (!key || !url || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return false
  try {
    const payload = JSON.stringify({id,ts:Date.now(),subject,text})
    const utf8 = new TextEncoder()
    const signer = await crypto.subtle.importKey('raw',utf8.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign'])
    const bytes = await crypto.subtle.sign('HMAC',signer,utf8.encode(payload))
    const signature = btoa(String.fromCharCode(...new Uint8Array(bytes)))
    const signal = AbortSignal.timeout(20000)
    let result = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      signal, redirect:'manual', cache:'no-store',
      body: JSON.stringify({payload,signature})
    })
    // ContentService returns the response at a one-time Google URL.
    if (result.status===302 || result.status===303) {
      const next = new URL(result.headers.get('location') || '')
      if (next.origin !== 'https://script.googleusercontent.com') return false
      result = await fetch(next,{signal,redirect:'error',cache:'no-store'})
    }
    return result.ok && (await result.json() as {ok?:boolean}).ok === true
  } catch {
    console.warn('KORUS mail unavailable')
    return false
  }
}
