import Link from 'next/link'
export default function NotFound(){return <div className="status-panel"><div className="eyebrow">404</div><h1>Page unavailable</h1><p>This archive page could not be found.</p><Link href="/" className="ui-button ui-primary">Return to overview</Link></div>}
