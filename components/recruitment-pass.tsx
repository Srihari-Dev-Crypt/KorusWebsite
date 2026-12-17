'use client';
import {ArrowUpRight,X} from 'lucide-react';
export function RecruitmentPass({headline,body,onClose}:{headline:string;body:string;onClose:()=>void}){
 return <section className="recruitment-pass">
  <div className="recruitment-pass-top"><span>KORUS / BACKSTAGE PASS</span><button autoFocus onClick={onClose} aria-label="Close recruitment announcement">Close <X size={18}/></button></div>
  <div className="recruitment-pass-body"><div className="recruitment-stamp">THE NEXT CHAPTER</div><h2 id="recruitment-heading">{headline}</h2><p>{body}</p></div>
  <div className="recruitment-pass-stub"><span>YOUR TALENT.<br/>OUR NEXT CHAPTER.</span><a href="/recruitment" target="_blank" rel="noopener noreferrer" onClick={onClose}>Continue exploring <ArrowUpRight size={18}/></a></div>
 </section>;
}
