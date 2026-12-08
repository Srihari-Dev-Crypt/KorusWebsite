import {requireAdmin} from '@/lib/auth/admin';
import {RecruitmentEditor} from './editor';
export const metadata={title:'Recruitment announcement | KORUS'};
export default async function Page(){
 const db=await requireAdmin();
 const [{data:draft,error},{data:published,error:publishedError}]=await Promise.all([
  db.from('recruitment_draft').select('headline,body,revision').eq('id',1).single(),
  db.from('recruitment_published').select('enabled,headline,body,announcement_version').eq('id',1).single()
 ]);
 return <><header className="ka-heading"><h1>Recruitment announcement</h1><p>Create the invitation to KORUS’s next chapter.</p></header>{error||publishedError||!draft||!published?<p>Announcement settings are unavailable. Please reload.</p>:<RecruitmentEditor initial={draft} published={published}/>}</>;
}
