'use client'
import {useRef,useState} from 'react'
import '../practice/practice.css'

export default function Complaints({mailReady}:{mailReady:boolean}){
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  const ticket=useRef('')
  return <div className="ph">
    <small>KORUS / Member support</small>
    <h1>Raise a Complaint</h1>
    <section className="ph-access">
      <p>Tell us what happened and how we can help. Your message goes to the society inbox at <a href="mailto:korus.ksac@gmail.com">korus.ksac@gmail.com</a>.</p>
      {mailReady ? <p>The Google account sending this form may retain a copy. For sensitive matters, email the society directly.</p>
        : <p>Automatic delivery is unavailable. Open your email app below and press Send there, or copy your message to the address above.</p>}
      <form onChange={()=>{ticket.current='';setStatus('')}} onSubmit={async e=>{
        e.preventDefault()
        if(busy)return
        const form=e.currentTarget
        const data=new FormData(form)
        if(!mailReady){
          const message=String(data.get('message')||'').trim()
          if(!message)return setStatus('Please enter your complaint.')
          location.href='mailto:korus.ksac@gmail.com?subject=KORUS%20Complaint&body='+encodeURIComponent(message)
          return
        }
        ticket.current ||= crypto.randomUUID()
        setBusy(true)
        try{
          const res=await fetch('/api/complaints',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({...Object.fromEntries(data),id:ticket.current})})
          if(res.status===429)return setStatus('Too many requests. Please wait a minute.')
          if(res.status===400)return setStatus('Please check your message and contact email.')
          if(!res.ok || !(await res.json()).ok)throw new Error()
          form.reset()
          ticket.current=''
          setStatus('Your complaint was accepted for email delivery.')
        }catch{
          setStatus('Delivery could not be confirmed. Your text is still here. Please use the email link above or retry.')
        }finally{setBusy(false)}
      }}>
        {mailReady && <label>Contact email (optional, for a reply)
          <input name="email" type="email" maxLength={254} disabled={busy}/>
        </label>}
        <label>Your complaint
          <textarea name="message" rows={8} maxLength={3000} required disabled={busy}
            style={{width:'100%',font:'inherit',color:'inherit',background:'transparent',border:'1px solid currentColor',padding:12,resize:'vertical'}}/>
        </label>
        <button disabled={busy} className="ph-primary">{busy?'Sending…':mailReady?'Send complaint':'Open email app'}</button>
        <p role="status">{status}</p>
      </form>
    </section>
  </div>
}
