'use client';
import {useEffect, useState} from 'react';
import {useRouter, usePathname} from 'next/navigation';
import {Radio} from 'lucide-react';
import {configured} from '@/lib/supabase/config';
import {createClient} from '@/lib/supabase/client';

export function ArchiveSync() {
  const router=useRouter();
  const pathname=usePathname();
  const enabled=configured && !pathname.startsWith('/login') && !pathname.startsWith('/auth');
  const [state,setState]=useState(configured?'Connecting':'Offline archive');
  const [last,setLast]=useState<Date|null>(null);
  useEffect(()=>{
    if (!enabled) return;
    const client=createClient();
    let active=true, connected=false;
    let pending:ReturnType<typeof setTimeout>;
    let generation=0;
    let revision:number|null=null;
    const sync=async()=>{
      const current=++generation;
      const {data,error}=await client.from('archive_revision').select('revision').eq('id',1).maybeSingle();
      if (!active || current!==generation) return;
      if(error || !data) {setState('Sync unavailable');return;}
      if(revision!==null && data.revision!==revision) window.dispatchEvent(new Event('korus:archive-change'));
      const changedRevision=revision!==null && data.revision!==revision;
      revision=data.revision;
      if(changedRevision) router.refresh();
      setLast(new Date());
      setState(connected?'Live updates':'Reconnecting');
    };
    const changed=()=>{clearTimeout(pending);pending=setTimeout(()=>void sync(),250);};
    const channel=client.channel('archive-revisions')
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'archive_revision'},changed)
      .subscribe(status=>{
        if(!active) return;
        connected=status==='SUBSCRIBED';
        if(connected) changed();
        else {setState(navigator.onLine?'Reconnecting':'Offline');}
      });
    const online=()=>{setState('Reconnecting');changed();};
    const offline=()=>{connected=false;setState('Offline');};
    const visible=()=>{if(document.visibilityState==='visible') changed();};
    window.addEventListener('online',online);
    window.addEventListener('offline',offline);
    document.addEventListener('visibilitychange',visible);
    return ()=>{
      active=false;
      clearTimeout(pending);
      void client.removeChannel(channel);
      window.removeEventListener('online',online);
      window.removeEventListener('offline',offline);
      document.removeEventListener('visibilitychange',visible);
    };
  },[router,enabled]);
  return <div className="archive-sync" role="status" title={last?'Last synchronized '+last.toLocaleString():configured?'Connecting to the archive':'Supabase has not been configured'}>
    <Radio size={15} aria-hidden="true"/><span>{state}{last&&<small>Synced {last.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small>}</span>
  </div>;
}
