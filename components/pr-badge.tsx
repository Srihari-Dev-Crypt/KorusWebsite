import {prLogo} from '@/lib/pr-logos'

export function PrBadge({name}:{name:string}) {
  const src = prLogo(name)
  if (!src) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={32} height={32} className="inline-block size-8 shrink-0 rounded-md align-middle" style={{clipPath:'inset(.4% round 15%)'}}/>
}
