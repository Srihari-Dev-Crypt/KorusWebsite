import {createClient} from './supabase/server'
import {configured} from './supabase/config'
import {prLogos} from './pr-logos'

// Stable profile IDs keep the artwork attached when an admin renames a crew.
const defaultLogos: Partial<Record<number,string>> = {
  1:'/images/crews/individual-music.webp',
  2:'/images/crews/karwaan.webp',
  3:'/images/crews/klavier.webp',
  4:'/images/crews/infinity-melody.webp',
  5:'/images/crews/dou.webp',
  6:'/images/crews/tec.webp',
  7:'/images/crews/navarasa.webp',
  8:'/images/crews/k-kube.webp',
  9:'/images/korus-logo.png',
  10:prLogos.rnd, 11:prLogos.operations, 12:prLogos.media, 13:prLogos.media
}

const defaultLeads: Partial<Record<number,string>> = {
  1:'Arnab Halder\nPratyush',
  2:'Atulanand Sahay\nAyush Pandey',
  3:'Sanchali Biswas\nShaili Seth',
  4:'Samir Das\nSatya Shubham Sahu',
  5:'Bipul Das\nPriyansh Yadav',
  6:'Shreya Nanda\nSwetnisha Pal Chowdhury',
  7:'Adrita Dutta\nIndrasish Krishna Deb',
  8:'Arunima Mitra\nSaikat Chakraborty',
  9:'Aabritti Karmakar',
  10:'Bibek Bhadra\nArya Abhinash Kumar',
  11:'Vaibhav Singh\nRajmani Jha',
  12:'Soumik Chatterjee\nSayantan Sarkar',
  13:'Atanu Das',
}

export const defaults = [
  'Individual Music', 'Karwaan', 'Klavier', 'Infinity Melody',
  'Demons of Underground (DoU)', 'The Ensemble Crew (TEC)', 'Navarasa', 'K-Kube', 'Individual Dance'
].map((name,index)=>({
  id:index+1, name, department:index<4?'Music':'Dance',
  description:'', leads:defaultLeads[index+1] ?? '', logo:defaultLogos[index+1] ?? '', revision:1
}))

export type Profile = typeof defaults[number] & {portraits?: {name:string,src:string}[]}

function withPortraits(row: Profile): Profile {
  const names = defaultLeads[row.id]
  if (!names) return row
  const portraits = names.toLowerCase().split('\n').map(name => ({
    name, src: name === 'bibek bhadra' ? '/images/crews/bibek-bhadra.jpg' : '/images/crews/'+name.replace(/\s+/g,'-')+'.webp'
  }))
  return {...row, portraits}
}

const domains = ['Research and Development (RnD)','Operations','Broadcasting','Graphic Designing']
  .map((name,index)=>({id:index+10,name,department:'PR',description:'',leads:defaultLeads[index+10] ?? '',logo:defaultLogos[index+10] ?? '',revision:1}))

export async function profiles(){
  if(!configured) return {rows:[...defaults,...domains].map(withPortraits),online:false,prOnline:false}
  const db=await createClient()
  async function read(table:'crew_profiles'|'pr_domains',fallback:Profile[]){
    const {data,error}=await db.from(table)
      .select('id,name,department,description,leads,logo,revision').order('id')
    if(!error && data?.length===fallback.length) return {rows:(data as Profile[]).map(row=>({
      ...row,logo:row.logo || defaultLogos[row.id] || '',
      leads:row.leads?.trim() || fallback.find(item=>item.id===row.id)?.leads || ''
    })), online:true}
    return {rows:fallback,online:false}
  }
  const [crews,pr]=await Promise.all([read('crew_profiles',defaults),read('pr_domains',domains)])
  return {rows:[...crews.rows,...pr.rows].map(withPortraits),online:crews.online,prOnline:pr.online}
}
