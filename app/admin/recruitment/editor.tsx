'use client';
import {useRef,useState,useTransition} from 'react';
import {RecruitmentPass} from '@/components/recruitment-pass';
import {manageRecruitment} from './actions';
export function RecruitmentEditor({initial,published}:{initial:{headline:string;body:string;revision:number};published:{enabled:boolean;headline:string;body:string;announcement_version:number}}){
 const [headline,setHeadline]=useState(initial.headline),[body,setBody]=useState(initial.body),[saved,setSaved]=useState(initial),[live,setLive]=useState(published),[reannounce,setReannounce]=useState(false),[message,setMessage]=useState('');
 const [pending,start]=useTransition(),dialog=useRef<HTMLDialogElement>(null);
 const dirty=headline!==saved.headline||body!==saved.body;
 function run(command:'save'|'publish'|'off'){
  setMessage('');start(async()=>{try{
   const result=await manageRecruitment(command,saved.revision,headline,body,reannounce);
   if(result.error){setMessage(result.error);return}
   setSaved({headline:command==='save'?headline:saved.headline,body:command==='save'?body:saved.body,revision:result.revision!});
   if(command==='publish'){setLive({enabled:true,headline:saved.headline,body:saved.body,announcement_version:live.announcement_version+(reannounce?1:0)});setReannounce(false)}
   if(command==='off')setLive({...live,enabled:false});
   setMessage(command==='save'?'Draft saved. The live announcement has not changed.':command==='off'?'Announcement turned off.':reannounce?'Published. Returning visitors can see it again.':'Published quietly. Previous dismissals are preserved.');
  }catch{setMessage('The request failed. Reload to confirm the saved state before retrying.')}});
 }
 return <div className="recruitment-editor">
  <section className="ka-box"><p className="ka-kicker">PRIVATE DRAFT</p><label htmlFor="recruit-headline">Headline</label><input id="recruit-headline" value={headline} maxLength={90} onChange={e=>setHeadline(e.target.value)} disabled={pending}/><label htmlFor="recruit-body">Supporting message</label><textarea id="recruit-body" value={body} maxLength={280} rows={4} onChange={e=>setBody(e.target.value)} disabled={pending}/><small>{body.length}/280 characters. Plain text only.</small><div className="recruitment-editor-actions"><button onClick={()=>run('save')} disabled={pending||!dirty||!headline.trim()||!body.trim()}>Save draft</button><button onClick={()=>dialog.current?.showModal()} disabled={pending}>Preview</button></div></section>
  <section className="ka-box"><p className="ka-kicker">PUBLIC ANNOUNCEMENT · {live.enabled?'LIVE':'OFF'}</p><h2>{live.headline}</h2><p>{live.body}</p><p>Save your draft before publishing. A quiet update respects existing dismissals.</p><label className="recruitment-check"><input type="checkbox" checked={reannounce} onChange={e=>setReannounce(e.target.checked)} disabled={pending}/> Show again to returning visitors</label><div className="recruitment-editor-actions"><button onClick={()=>run('publish')} disabled={pending||dirty}>Publish saved draft</button><button onClick={()=>run('off')} disabled={pending||!live.enabled}>Turn off</button></div>{dirty&&<small>You have unsaved changes.</small>}<p role="status">{pending?'Saving…':message}</p></section>
  <dialog ref={dialog} className="recruitment-dialog" aria-label="Private announcement preview"><RecruitmentPass headline={headline} body={body} onClose={()=>dialog.current?.close()}/></dialog>
 </div>;
}
