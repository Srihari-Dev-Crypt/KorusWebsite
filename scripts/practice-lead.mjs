import { issue } from '../lib/practice-local.ts'
import { crews } from '../lib/practice.ts'
const [email,number,roll,mode]=process.argv.slice(2)
if(!email||!number||!roll){
 console.log('Usage: node --experimental-strip-types scripts/practice-lead.mjs EMAIL CREW_NUMBER ROLL [--reset]')
 crews.forEach((name,i)=>console.log(i+1,name))
}else{
 try{
 console.log('Temporary password (shown once, valid 24 hours):',issue(email,Number(number)-1,roll,mode==='--reset'))
 }catch(e){console.error(e.message);process.exitCode=1}
}
