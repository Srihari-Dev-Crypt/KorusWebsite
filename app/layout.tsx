import type { Metadata } from 'next'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '@fontsource/dm-sans/600.css'
import '@fontsource/dm-sans/700.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import './globals.css'
import './public.css'
import { Shell } from '@/components/shell'
export const metadata: Metadata = {title:{default:'Overview · KORUS Performance Archive',template:'%s · KORUS'},description:'The official music and dance performance archive of KORUS.'}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><body><Shell>{children}</Shell></body></html>}
export const dynamic = 'force-dynamic'
