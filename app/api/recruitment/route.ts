import {createClient} from '@/lib/supabase/server';
export async function GET(){
 try{
  const db=await createClient();
  const {data,error}=await db.from('recruitment_published').select('headline,body,announcement_version').eq('id',1).eq('enabled',true).maybeSingle();
  // Replace only the original teaser. Later publications remain admin-controlled.
  if(data?.announcement_version===1 && data.headline==='WE ARE RECRUITING SOON!' && data.body==='Your next stage. Your next crew. Stay tuned.'){
    data.headline='WE ARE RECRUITING!';
    data.body='Registration is open for the KORUS Recruitment Drive 2026–27.';
  }
  return Response.json({announcement:error?null:data},{status:error?503:200,headers:{'Cache-Control':'private, no-store'}});
 }catch{return Response.json({announcement:null},{status:503,headers:{'Cache-Control':'private, no-store'}})}
}
