'use client'
import { Button } from '@/components/ui/button'
export default function ErrorPage({reset}:{error:Error;reset:()=>void}){
 return <section className="status-panel" role="alert"><h1>Unable to load the archive</h1><p>The request could not be completed. Try loading this page again.</p><Button onClick={reset}>Try again</Button></section>
}
