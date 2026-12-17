import 'server-only'
import {getCloudflareContext} from '@opennextjs/cloudflare'
import defaults from '@/app/gallery/albums.json'

type Album={name:string,ids:string[],updated:number}
type Store={
  list(options:{prefix:string,cursor?:string}):Promise<{keys:{metadata?:Album}[],list_complete:boolean,cursor?:string}>
  put(key:string,value:string,options:{metadata:Album}):Promise<void>
}
function store(){
  return (getCloudflareContext().env as unknown as {KORUS_GALLERY:Store}).KORUS_GALLERY
}
export async function saveAlbum(name:string,ids:string[]){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name.toLowerCase()))
  const key=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
  const metadata={name,ids,updated:Date.now()}
  await store().put('album:'+key,JSON.stringify(metadata),{metadata})
}
export async function galleryAlbums(){
  const saved:Album[]=[]
  try {
    let cursor:string|undefined
    do {
      const page=await store().list({prefix:'album:',cursor})
      for(const {metadata} of page.keys)if(metadata)saved.push(metadata)
      cursor=page.list_complete?undefined:page.cursor
    } while(cursor)
  } catch {
    console.warn('Gallery storage unavailable')
    return defaults
  }
  const names=new Set(saved.map(a=>a.name.toLowerCase()))
  return [...saved.sort((a,b)=>b.updated-a.updated),...defaults.filter(a=>!names.has(a.name.toLowerCase()))]
}
