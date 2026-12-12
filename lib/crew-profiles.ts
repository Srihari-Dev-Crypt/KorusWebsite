import {createClient} from './supabase/server'
import {configured} from './supabase/config'

export const defaults = [
  'Individual Music', 'Karwaan', 'Klavier', 'Infinity Melody',
  'Demons of Underground (DoU)', 'The Ensemble Crew (TEC)', 'Navarasa', 'K-Kube', 'Individual Dance'
].map((name,index)=>({
  id:index+1, name, department:index<4?'Music':'Dance',
  description:'', leads:'', logo:'', revision:1
}))

export type Profile = typeof defaults[number]

export async function profiles(){
  if(configured){
    const db=await createClient()
    const {data,error}=await db.from('crew_profiles')
      .select('id,name,department,description,leads,logo,revision').order('id')
    if(!error && data?.length===defaults.length) return {rows:data as Profile[], online:true}
  }
  return {rows:defaults,online:false}
}
