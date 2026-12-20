import {ArrowUpRight} from 'lucide-react'
import './crew-instagram.css'

const handles: Partial<Record<number,string>> = {
  1:'individual.korus', 2:'karwaan_kiit', 3:'klavier__music', 4:'infinitymelody.official',
  5:'doucrew', 6:'theensemblecrew', 7:'_navarasa._', 8:'k_kube_'
}

export function CrewInstagram({id}:{id:number}){
  const handle=handles[id]
  if(!handle)return null
  return <a className="crew-social" href={`https://www.instagram.com/${handle}/`}
    target="_blank" rel="noopener noreferrer" aria-label={`Instagram @${handle}`}>
    @{handle} <ArrowUpRight size={16} aria-hidden="true"/>
  </a>
}
