'use server';
import Papa from 'papaparse';
import {z} from 'zod';
import {requireAdmin} from '@/lib/auth/admin';
import {revalidatePath} from 'next/cache';
const rowSchema=z.object({department:z.enum(['music','dance','pr']),name:z.string().trim().min(1).max(160),roll_number:z.string().trim().min(1).max(80),crew:z.string().trim().max(180),role:z.string().trim().max(180)});
export async function importMembers(csv:string,commit:boolean){
 const db=await requireAdmin();
 if(typeof csv!=='string'||csv.length>1000000||typeof commit!=='boolean')throw Error('Invalid import request. Use a CSV under 1 MB.');
 const parsed=Papa.parse<Record<string,string>>(csv,{header:true,skipEmptyLines:'greedy',transformHeader:h=>h.replace(/^\uFEFF/,'').trim().toLowerCase()});
 if(parsed.errors.length)throw Error('CSV formatting is invalid.');
 const errors:string[]=[];const rows:z.infer<typeof rowSchema>[]=[];const keys=new Set<string>();
 if(parsed.data.length>1000||!parsed.data.length)throw Error('Import between 1 and 1,000 members at a time.');
 parsed.data.forEach((raw,i)=>{
 const result=rowSchema.safeParse({...raw,department:raw.department?.trim().toLowerCase(),roll_number:raw.roll_number?.trim().toUpperCase(),crew:raw.crew||'',role:raw.role||''});
 if(!result.success){errors.push('Row '+(i+2)+': '+result.error.issues.map(e=>e.path.join('.')+' '+e.message).join(', '));return;}
 const key=result.data.department+':'+result.data.roll_number;
 if(keys.has(key))errors.push('Row '+(i+2)+': repeated department and roll number.');
 keys.add(key);rows.push(result.data);
 });
 if(commit&&!errors.length){const {error}=await db.rpc('import_members',{records:rows});if(error)throw Error('Import could not be saved. Please retry.');revalidatePath('/members');return {rows,errors,saved:true};}
 return {rows,errors,saved:false};
}
