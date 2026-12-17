import {createHash,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import {mkdirSync,readFileSync,renameSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {apply,listedLead,crews,empty,institutional,Invalid,ist,tick,view,type Actor,type State} from './practice.ts'

type Credential={salt:string,hash:string,temporaryUntil:number,session?:string,expires?:number}
type Store={state:State,credentials:Record<string,Credential>,attempts:Record<string,number[]>}
const token=()=>randomBytes(32).toString('base64url')
const digest=(s:string)=>createHash('sha256').update(s).digest('hex')
function hash(password:string,salt:string){
 return scryptSync(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})
}
function credential(password:string,temporary=false):Credential{
 const salt=token()
 return {salt,hash:hash(password,salt).toString('hex'),temporaryUntil:temporary?Date.now()+86400000:0}
}
function file(){
 if(process.env.NODE_ENV==='production')throw new Error('Local only')
 return join(process.cwd(),'.tmp','practice-private','store.json')
}
function read():Store{
 return existsSync(file())?JSON.parse(readFileSync(file(),'utf8')):{state:empty(),credentials:{},attempts:{}}
}
function save(s:Store){
 const path=file()
 mkdirSync(join(path,'..'),{recursive:true,mode:0o700})
 const temp=path+'.'+token()
 writeFileSync(temp,JSON.stringify(s),{mode:0o600,flag:'wx'})
 renameSync(temp,path)
}
export function issue(email:string,crew:number,roll:string,reset=false){
 email=email.trim().toLowerCase()
 if(!listedLead({email,roll,crew,status:"Approved",match:false,id:""})||!institutional(email)||!Number.isInteger(crew)||!crews[crew]||!/^[-a-z0-9]{3,32}$/i.test(roll))throw new Invalid('Check KIIT email, crew and roll number.')
 const store=read()
 let lead=store.state.leads.find(l=>l.email===email)
 if(reset){
 if(!lead||lead.crew!==crew||lead.roll!==roll||lead.status!=='Approved')throw new Invalid('Check the approved lead details.')
 }else{
 if(lead||store.state.leads.some(l=>l.roll===roll&&l.crew===crew))throw new Invalid('Lead already exists.')
 lead={id:crypto.randomUUID(),crew,roll,email,status:'Approved',match:false}
 store.state.leads.push(lead)
 }
 const password=randomBytes(18).toString('base64url')
 store.credentials[lead.id]=credential(password,true)
 delete store.attempts[digest(email)]
 save(store)
 return password
}
export function localAccess(cookie:string){
 if(!cookie)return false
 const s=read()
 return s.state.leads.some(l=>{
 const c=s.credentials[l.id]
 return listedLead(l)&&c?.session===digest(cookie)&&!c.temporaryUntil&&Number(c.expires)>Date.now()
 })
}
export function localHub(p:Record<string,string>,cookie:string,admin?:Actor){
 const store=read(),s=store.state,now=Date.now()
 const find=()=>s.leads.find(l=>listedLead(l)&&store.credentials[l.id]?.session===digest(cookie)&&Number(store.credentials[l.id]?.expires)>now)
 let lead=cookie?find():undefined
 let session:string|undefined
 function rotate(c:Credential){
 session=token()
 c.session=digest(session)
 c.expires=c.temporaryUntil?Math.min(c.temporaryUntil,now+600000):now+8*3600000
 }
 if(p.action==='login'){
 const email=(p.email||'').trim().toLowerCase()
 const key=digest(email)
 const attempts=(store.attempts[key]??[]).filter(t=>now-t<900000)
 const recent=(store.attempts.all??[]).filter(t=>now-t<60000)
 if(attempts.length>=5||recent.length>=20)throw new Invalid('Too many attempts. Try again later.')
 lead=s.leads.find(l=>listedLead(l)&&l.email===email)
 const c=lead&&store.credentials[lead.id]
 const value=hash(p.password||'',c?.salt??'unassigned')
 if(!c||!timingSafeEqual(value,Buffer.from(c.hash,'hex'))||(c.temporaryUntil&&c.temporaryUntil<=now)){
 store.attempts[key]=[...attempts,now];store.attempts.all=[...recent,now];save(store)
 throw new Invalid('Invalid email or password, or the temporary password expired.')
 }
 delete store.attempts[key]
 rotate(c)
 save(store)
 }
 if(p.action==='logout'){
 if(lead){delete store.credentials[lead.id].session;save(store)}
 return {data:null,session:''}
 }
 if(!lead&&!admin)return {data:null,session:undefined}
 const actor=lead?{id:lead.id,email:lead.email,admin:false}:admin!
 const c=lead&&store.credentials[lead.id]
 if(c?.temporaryUntil){
 if(p.action!=='change')return {data:{changeRequired:true},session}
 const password=p.password||''
 if(password.length<15||password.length>128||password!==password.trim()||new Set(password.toLowerCase()).size<6||password.toLowerCase().includes(actor.email.toLowerCase())||hash(password,c.salt).toString('hex')===c.hash)
 throw new Invalid('Choose a different passphrase of 15–128 characters, without your email or leading or trailing spaces.')
 const updated=credential(password)
 store.credentials[actor.id]=updated
 rotate(updated)
 save(store)
 }else if(p.action==='change')throw new Invalid('Sign in with a temporary password first.')
 const before=JSON.stringify(s)
 tick(s,ist())
 if(p.action&&!['change','login'].includes(p.action)){
 if(p.action==='apply')throw new Invalid('Contact your administrator.')
 apply(s,actor,p,ist(),p.action==='lead'&&s.leads.some(l=>l.id===p.id&&!!store.credentials[l.id]))
 if(p.action==='lead'&&p.status!=='Approved'&&store.credentials[p.id])delete store.credentials[p.id].session
 }
 if(before!==JSON.stringify(s))save(store)
 return {data:view(s,actor,ist()),session}
}
