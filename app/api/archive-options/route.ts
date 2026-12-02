import {NextRequest,NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {configured} from '@/lib/supabase/config';

export async function GET(request:NextRequest) {
  const section=request.nextUrl.searchParams.get('section')??'', q=(request.nextUrl.searchParams.get('q')??'').trim().slice(0,100);
  const headers={'Cache-Control':'private, no-store'};
  if(!['events','crews','performers'].includes(section)) return NextResponse.json({results:[]},{status:400,headers});
  if(!configured) return NextResponse.json({results:[]},{status:503,headers});
  let query=(await createClient()).from('archive_directory').select('id,name').eq('section',section);
  if(q) query=query.ilike('name','%'+q.replace(/[\\%_]/g,'\\$&')+'%');
  const {data,error}=await query.order('name').order('id').limit(15);
  return NextResponse.json({results:data??[]},{status:error?503:200,headers});
}
