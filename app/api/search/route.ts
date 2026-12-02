import {NextRequest,NextResponse} from 'next/server';
import {searchArchive} from '@/lib/archive';
import {configured} from '@/lib/supabase/config';

export async function GET(request:NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  const headers={'Cache-Control':'private, no-store'};
  if (q.length>100) return NextResponse.json({results:[],error:'Search is limited to 100 characters.'},{status:400,headers});
  if (!configured) return NextResponse.json({results:[],error:'The archive connection is not configured.'},{status:503,headers});
  try {
    const results=await searchArchive(q);
    return NextResponse.json({results},{headers});
  } catch {
    return NextResponse.json({results:[],error:'Search is temporarily unavailable.'},{status:503,headers});
  }
}
