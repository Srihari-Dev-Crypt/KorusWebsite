import {createClient} from './supabase/server'
import {configured} from './supabase/config'

// Stable profile IDs keep the artwork attached when an admin renames a crew.
const defaultLogos: Partial<Record<number,string>> = {
  1:'/images/crews/individual-music.webp',
  2:'/images/crews/karwaan.webp',
  3:'/images/crews/klavier.webp',
  5:'/images/crews/dou.webp',
  6:'/images/crews/tec.webp',
  7:'/images/crews/navarasa.webp',
  8:'/images/crews/k-kube.webp',
  9:'/images/korus-logo.png'
}

export const defaults = [
  'Individual Music', 'Karwaan', 'Klavier', 'Infinity Melody',
  'Demons of Underground (DoU)', 'The Ensemble Crew (TEC)', 'Navarasa', 'K-Kube', 'Individual Dance'
].map((name,index)=>({
  id:index+1, name, department:index<4?'Music':'Dance',
  description:'', leads:'', logo:defaultLogos[index+1] ?? '', revision:1
}))

export type Profile = typeof defaults[number]

export async function profiles(){
  if(configured){
    const db=await createClient()
    const {data,error}=await db.from('crew_profiles')
      .select('id,name,department,description,leads,logo,revision').order('id')
    if(!error && data?.length===defaults.length) return {rows:(data as Profile[]).map(row=>({...row,logo:row.logo || defaultLogos[row.id] || ''})), online:true}
  }
  return {rows:defaults,online:false}
}
