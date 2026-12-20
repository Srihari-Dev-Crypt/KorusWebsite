'use client'
import {useId,useEffect,useRef,useState,type PointerEvent} from 'react'
import Link from 'next/link'
import {ArrowLeft,ArrowRight,ArrowDown,ArrowUpRight,Pause,Play,X} from 'lucide-react'
import {useEntrance} from './site-entrance'
import type {Profile} from '@/lib/crew-profiles'
import './disc-showcase.css'
import {CrewLeads} from './crew-leads'
import {CrewInstagram} from './crew-instagram'

const sides=['Music','Dance','Public Relations']
// Media is a showcase entry, separate from the individual PR directory domains.
function prDiscs(crews:Profile[]):Profile[]{
  return ['RnD','Operations','Media','Graphic Designing'].map((name,i)=>{
    const profile=crews.find(c=>c.department==='PR'&&c.id===10+i)
    return {id:profile?.id??100+i,name,department:'Public Relations',logo:profile?.logo || '/images/korus-logo.png',
      description:profile?.description||'',leads:profile?.leads||'',portraits:profile?.portraits,revision:profile?.revision??1}
  })
}
// The member directory uses historical crew spellings.
const aliases:Record<number,string> = {
  1:'Individual',2:'Karwaan',3:'Klavier',4:'Infinity',
  5:'Do-U',6:'TEC',7:'Navarasa',8:'KKube',9:'Individual Dance'
}
const number=(n:number)=>String(n).padStart(2,'0')
function Disc({crew,code,selected}:{crew:Profile;code:string;selected:boolean}){
  const rim=useId()

  return <span className="cd-body" data-art={crew.logo} aria-hidden="true">
    <span className="cd-edge"/>
    <span className="cd-face">
      <span className="cd-print">
        <img src={crew.logo} alt="" fetchPriority={selected?'high':'low'} draggable={false}/>
        <svg viewBox="0 0 400 400">
          <defs><path id={rim} d="M 20 200 a180 180 0 1 1 360 0 a180 180 0 1 1 -360 0"/></defs>
          <text><textPath href={'#'+rim} startOffset="25%" textAnchor="middle">KORUS  •  MUSIC &amp; DANCE SOCIETY  •  KIIT  •  2026 — 27</textPath></text>
          <path id={rim+'-title'} d="M 12 200 A 188 188 0 0 0 388 200" fill="none"/>
          <text fontSize={crew.name.length>24?14:18} fontWeight="bold"><textPath href={'#'+rim+'-title'} startOffset="50%" textAnchor="middle">{crew.name}  •  {code}</textPath></text>
        </svg>
      </span>
      <span className="cd-hub"/>
    </span>
    <span className="cd-face cd-reverse">
      <span className="cd-hub"/>
      {crew.logo&&<img src={crew.logo} alt="" draggable={false}/>}
      <small>KORUS &nbsp; • &nbsp; {code}</small>
    </span>
  </span>
}

function Wordmark(){
  return <div className="cd-mark" aria-hidden="true">
    <div className="chrome-base"/>
    <div className="cd-fill">
      <div className="chrome-sheen"/>
      {[[3,10],[21,25],[36,78],[55,18],[66,88],[92,9]].map(([x,y],i)=>
        <i key={x} style={{left:x+'%',top:y+'%',animationDelay:-i*.83+'s'}}/>)}
    </div>
    <div className="record-script">The Official Music and Dance Society of KIIT</div>
  </div>
}
const ramp=(p:number,start:number,end:number)=>{
  const t=Math.max(0,Math.min(1,(p-start)/(end-start)))
  return t*t*(3-2*t)
}

export function DiscShowcase({crews}:{crews:Profile[]}){
  const {ready}=useEntrance()
  const [side,setSide]=useState('Music'),[index,setIndex]=useState(0)
  const [open,setOpen]=useState(false),[paused,setPaused]=useState(false)
  const [visible,setVisible]=useState(false),[reduced,setReduced]=useState(false)
  const root=useRef<HTMLElement>(null),stage=useRef<HTMLDivElement>(null)
  const drag=useRef<{x:number;y:number;time:number;id:number;dx:number}|null>(null)
  const touchRelease=useRef(false)
  const suppress=useRef(false)
  const pr=side==='Public Relations'
  const letter='ABC'[sides.indexOf(side)]
  const list=pr?prDiscs(crews):crews.filter(c=>c.department===side)
  const n=list.length, current=((index%n)+n)%n, crew=list[current]
  const code=(i:number)=>(letter)+number(i+1)
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>setReduced(media.matches)
    update()
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting))
    observer.observe(root.current!)
    media.addEventListener('change',update)
    return ()=>{observer.disconnect();media.removeEventListener('change',update)}
  },[])
  useEffect(()=>{
    const scene=root.current
    if(!scene)return
    const track=scene.parentElement!
    const spacer=scene.nextElementSibling as HTMLElement
    const slots=scene.querySelectorAll<HTMLElement>('.cd-slot:not(:disabled)')
    let frame=0,last=-1,offset=0,distance=0
    function draw(){
      frame=0
      const p=distance?Math.min(1,Math.max(0,(offset-track.getBoundingClientRect().top)/distance)):0
      if(p===last)return
      last=p
      const fade=ramp(p,0,.16), sweep=ramp(p,.35,.77), zoom=ramp(p,.76,1)
      const style=track.style
      style.setProperty('--copy',String(1-fade))
      style.setProperty('--sweep',(-25+150*sweep)+'%')
      style.setProperty('--growth',String(.94+.06*zoom))
      style.setProperty('--signature',String(ramp(p,.54,.8)))
      style.setProperty('--artist',String(ramp(p,.31,.69)))
      style.setProperty('--turn',ramp(p,0,.58)*74+'deg')
      style.setProperty('--lift',(-7*ramp(p,.25,.76))+'%')
      track.toggleAttribute('data-exit',p>.14)
      slots.forEach(slot=>{
        const side=Number(slot.dataset.pos)
        const t=side?ramp(p,.09,.58):ramp(p,.16,.74)
        slot.style.translate=side?side*t*52+'vw '+(-side*t*32)+'vh':'0 '+(-t*9)+'vh'
        slot.style.setProperty('--bank',side?side*t*60+'deg':'y '+(open?-78:68)*t+'deg')
        slot.style.setProperty('--shrink',String(1-t*(side ? .24 : open ? .56 : .82)))
        slot.style.opacity=String(1-ramp(p,side ? .3 : .48,side ? .55 : .74))
      })
    }
    function measure(){
      offset=Math.min(parseFloat(getComputedStyle(track).getPropertyValue('--header')),innerHeight-scene!.offsetHeight)
      distance=spacer.offsetHeight
      track.style.setProperty('--pin',offset+'px')
      track.style.setProperty('--extra',Math.max(0,-offset)+'px')
      last=-1
      schedule()
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
    const observer=new ResizeObserver(measure)
    observer.observe(scene)
    observer.observe(spacer)
    measure()
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',measure)
    return ()=>{
      observer.disconnect()
      window.removeEventListener('scroll',schedule)
      window.removeEventListener('resize',measure)
      cancelAnimationFrame(frame)
      slots.forEach(slot=>{for(const k of ['translate','--bank','--shrink','opacity'])slot.style.removeProperty(k)})
    }
  },[open,index,side,n])
  if(!crew)return <Link href="/our-crews">Explore crews</Link>
  const alias=aliases[crew.id],dept=side.toLowerCase()
  function select(i:number){
    setOpen(false)
    setIndex(previous=>previous+i-current)
  }
  function flip(value:boolean){
    setOpen(value)
    requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>(value?'.cd-close':'.cd-slot[data-pos="0"]')?.focus({preventScroll:true}))
  }
  function move(e:PointerEvent<HTMLDivElement>){
    const d=drag.current
    if(d&&d.id===e.pointerId&&!open){
      const dx=e.clientX-d.x
      if(!d.dx&&Math.abs(dx)<Math.max(7,Math.abs(e.clientY-d.y)))return
      suppress.current=true
      d.dx=dx
      e.currentTarget.dataset.drag='true'
      e.currentTarget.style.setProperty('--pull',Math.tanh(dx/(innerWidth*.42))*innerWidth*.31+'px')
    }else if(e.pointerType==='mouse'&&!reduced&&!paused&&!open){
      e.currentTarget.style.setProperty('--tilt',((e.clientX/innerWidth-.5)*9)+'deg')
    }
  }
  function end(e:PointerEvent<HTMLDivElement>){
    const d=drag.current
    if(!d||d.id!==e.pointerId)return
    drag.current=null
    delete e.currentTarget.dataset.drag
    e.currentTarget.style.setProperty('--pull','0px')
    // Touch capture can finish without a synthetic click after a swipe.
    if(e.pointerType==='touch'){
      touchRelease.current=true
      suppress.current=true
      if(e.type==='pointerup'&&!d.dx&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<10){
        const slot=(e.target as Element).closest<HTMLButtonElement>('.cd-slot')
        if(slot&&!slot.disabled){
          const step=Number(slot.dataset.pos)
          if(step)select(current+step)
          else flip(!open)
        }
      }
    }
    if(e.type==='pointerup'&&Math.abs(d.dx)>Math.min(68,20+(performance.now()-d.time)*.12))select(current-Math.sign(d.dx))
  }
  return <div className="cd-track"><section className="disc-show" aria-label="KORUS crew collection" ref={root} data-open={open} data-shine={visible&&ready&&!paused&&!reduced}
    onFocusCapture={e=>{
      const track=e.currentTarget.parentElement!
      if(track.hasAttribute('data-exit'))track.scrollIntoView({block:'start',behavior:'instant'})
    }}
    data-play={visible&&ready&&!reduced&&!paused&&!open}
    onPointerDownCapture={()=>{touchRelease.current=false}}
    onClickCapture={e=>{
      // The layout can move before the browser dispatches the follow-up click.
      if(touchRelease.current&&e.detail){
        touchRelease.current=false
        e.preventDefault()
        e.stopPropagation()
      }
    }}
    onKeyDown={e=>{
      if(e.key==='Escape'&&open)flip(false)
      if(!open&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
        e.preventDefault();select(current+(e.key==='ArrowRight'?1:-1))
        requestAnimationFrame(()=>stage.current?.querySelector<HTMLButtonElement>('[data-pos="0"]')?.focus({preventScroll:true}))
      }
    }}>
    <div className="poster" data-side={side} aria-hidden="true">
      <Wordmark/>
      <div className="poster-credit"><span>Side {letter} / {side}</span><span>KIIT Music &amp; Dance Society</span></div>
    </div>
    <div className="cd-catalog" aria-hidden="true"><span>KR—{code(current)}　 /　{side}</span><span>KIIT　·　26—27</span></div>
    <div className="cd-copy">
      <div className="cd-switch">{sides.map((s,i)=><button key={s} disabled={i<2&&!crews.some(c=>c.department===s)} aria-pressed={side===s}
        onClick={()=>{if(s!==side){setSide(s);setOpen(false);setIndex(0)}}}>Side {'ABC'[i]} <span>/</span> {s}</button>)}</div>
      <h1 aria-live="polite" data-long={crew.name.length>15} key={crew.id}>{crew.name}</h1>
      {!open&&<button className="cd-explore" onClick={()=>flip(true)}>Explore crew <ArrowUpRight size={18}/></button>}
    </div>
    <div className="cd-stage" ref={stage} onPointerDown={e=>{
      if(e.button!==0||!e.isPrimary)return
      suppress.current=false
      drag.current={x:e.clientX,y:e.clientY,time:performance.now(),id:e.pointerId,dx:0}
      const target=(e.target as Element).closest('button')||e.currentTarget
      target.setPointerCapture(e.pointerId)
    }} onPointerLeave={e=>{if(!drag.current)e.currentTarget.style.removeProperty('--tilt')}} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      {[-2,-1,0,1,2].map(pos=>{
        // Keep the same physical disc mounted as it glides through the viewport.
        const i=((current+pos)%n+n)%n
        const item=list[i]
        const selected=pos===0
        return <button type="button" key={side+(index+pos)} aria-hidden={Math.abs(pos)>1||open&&!selected} className="cd-slot" data-pos={pos}
          disabled={Math.abs(pos)>1||open&&!selected} tabIndex={selected?0:-1}
          aria-label={selected?(open?'Return to collection':'Explore '+item.name):'Select '+item.name}
          aria-expanded={selected?open:undefined}
          onClick={e=>{if(e.detail&&suppress.current){suppress.current=false;return}
            if(selected)flip(!open);else select(current+pos)}}>
          <Disc crew={item} code={code(i)} selected={selected}/>
        </button>
      })}
    </div>
    {open?<div className="cd-details">
      <button className="cd-close" onClick={()=>flip(false)}><X size={17}/> Back to collection</button>
      <p>{crew.description||(pr?'Domain introduction coming soon.':'Crew introduction coming soon.')}</p>
      <CrewInstagram id={crew.id}/>
      <small>{pr && crew.name==='Media'?'Broadcasting leads':'Crew leads'}</small><CrewLeads crew={crew}/>
      {pr?<><Link href="/our-crews#pr">Explore Public Relations <ArrowUpRight/></Link>
      <Link href="/gallery">View gallery <ArrowUpRight/></Link></>:<>
      <Link prefetch={false} href={'/members?department='+dept+'&crew='+encodeURIComponent(alias)}>Meet the members <ArrowUpRight/></Link>
      <Link prefetch={false} href={'/'+dept+'?q='+encodeURIComponent(alias)}>Search performances <ArrowUpRight/></Link></>}
    </div>:<div className="cd-controls">
      <a href="#latest-events"><ArrowDown size={17}/> Latest events</a>
      <div>
        {!reduced&&<button aria-label={paused?'Play rotation':'Pause rotation'} onClick={()=>setPaused(!paused)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>}
        <button aria-label="Previous crew" onClick={()=>select(current-1)}><ArrowLeft/></button>
        <output>{code(current)} <span>/ {number(n)}</span></output>
        <button aria-label="Next crew" onClick={()=>select(current+1)}><ArrowRight/></button>
      </div>
    </div>}
  </section><div className="cd-distance" aria-hidden="true"/></div>
}
