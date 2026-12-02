'use client';
import {useState} from 'react';
import {importMembers} from './actions';
export function MembersImport(){
 const [csv,setCsv]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [preview,setPreview]=useState<Awaited<ReturnType<typeof importMembers>>|null>(null);
 async function run(commit:boolean){setBusy(true);setMessage('');try{const r=await importMembers(csv,commit);setPreview(r);if(r.saved){setMessage('Members saved and published.');setCsv('');}}catch(e){setMessage(e instanceof Error?e.message:'Import failed.');}finally{setBusy(false)}}
 return <section className="ka-box ka-stack"><a href="/templates/members.csv" download>Download CSV template</a><p>Columns are department, name, roll_number, crew and role. Use music, dance or pr. Roll numbers are available only to signed-in members.</p><label>Member CSV<input type="file" accept=".csv,text/csv" onChange={async e=>{setPreview(null);setMessage('');const file=e.target.files?.[0];if(file&&file.size<=1000000)setCsv(await file.text());else{setCsv('');setMessage('Choose a CSV smaller than 1 MB.')}}}/></label><button disabled={!csv||busy} onClick={()=>run(false)} className="ka-secondary">Preview import</button>
 {message&&<p role="status">{message}</p>}{preview&&<><p>{preview.rows.length} members validated.</p>{preview.errors.map((e,i)=><p key={i} role="alert">{e}</p>)}<div className="member-table"><table><thead><tr><th>Name</th><th>Department</th><th>Roll number</th><th>Crew / role</th></tr></thead><tbody>{preview.rows.slice(0,50).map((r,i)=><tr key={i}><td>{r.name}</td><td>{r.department}</td><td>{r.roll_number}</td><td>{r.department==='pr'?r.role:r.crew}</td></tr>)}</tbody></table></div>{preview.rows.length>50&&<p>Showing the first 50 rows.</p>}<button className="ka-primary" disabled={busy||!!preview.errors.length||preview.saved} onClick={()=>{if(confirm('Publish these members to the society roster?'))void run(true)}}>Confirm import</button></>}</section>
}
