'use server';
import {requireAdmin} from '@/lib/auth/admin';
import {revalidatePath} from 'next/cache';
export async function manageRecruitment(command:'save'|'publish'|'off',revision:number,headline:string,body:string,reannounce:boolean){
 const db=await requireAdmin();
 if(!['save','publish','off'].includes(command)||!Number.isSafeInteger(revision)||revision<1||typeof reannounce!=='boolean'||typeof headline!=='string'||typeof body!=='string'||!headline.trim()||headline.length>90||!body.trim()||body.length>280)return {error:'Check the headline and message lengths.'};
 const {data,error}=await db.rpc('manage_recruitment',{command,expected_revision:revision,new_headline:headline,new_body:body,reannounce});
 if(error)return {error:error.code==='40001'?'Another administrator changed this announcement. Reload before editing.':'Could not save the announcement. Your session may have expired; reload and try again.'};
 revalidatePath('/admin/recruitment');
 return {revision:Number(data)};
}
