'use client'

import {useId, useRef, type ReactNode} from 'react'
import {ArrowUpRight, ContactRound, Phone, X} from 'lucide-react'

export type Contact = {ig:string, phone:string}

export function ContactPhoto({name,role,contact,children}:{
  name:string, role:string, contact:Contact, children:ReactNode
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const title=useId()
  return <>
    <button type="button" className="team-photo" aria-label={'Contact '+name} aria-haspopup="dialog"
      onClick={()=>dialog.current?.showModal()}>
      {children}
      <ContactRound size={32} aria-hidden="true"/>
    </button>
    <dialog ref={dialog} className="team-contact" aria-labelledby={title}
      onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
      <div>
        <button type="button" aria-label="Close contact" onClick={()=>dialog.current?.close()}><X/></button>
        <small>{role}</small>
        <strong id={title}>{name}</strong>
        <a href={'https://www.instagram.com/'+contact.ig+'/'} target="_blank" rel="noopener noreferrer">
          <span><small>Instagram</small>@{contact.ig}</span><ArrowUpRight/>
        </a>
        <a href={'tel:'+contact.phone}>
          <span><small>Phone</small>+91 {contact.phone.slice(3,8)} {contact.phone.slice(8)}</span><Phone size={19}/>
        </a>
      </div>
    </dialog>
  </>
}
