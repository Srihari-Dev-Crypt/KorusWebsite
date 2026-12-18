import type { Profile } from '@/lib/crew-profiles'

export function CrewLeads({crew}: {crew: Profile}) {
  if (!crew.leads) return <p>To be announced</p>
  return <div className="my-3 flex flex-wrap gap-4">
    {crew.leads.split(/\r?\n/).map(name => {
      const photo = crew.portraits?.find(item => item.name === name.trim().toLowerCase())?.src
      return <span className="flex items-center gap-2 text-sm font-medium" key={name}>
        {photo && <span className="size-14 shrink-0 overflow-hidden rounded-full"><img className={photo.endsWith("/bibek-bhadra.jpg") ? "size-full object-cover object-top origin-[50%_40%] scale-200" : "size-full object-cover"} width={56} height={56} src={photo} alt="" loading="eager"/></span>}
        {name}
      </span>
    })}
  </div>
}
