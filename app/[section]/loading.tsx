import '@/components/archive.css';

export default function ArchiveLoading() {
  return <div className="ar-page ar-loading" role="status" aria-label="Loading archive records">
    <div className="ar-load-hero" aria-hidden="true"/><div className="ar-panel" aria-hidden="true">{[0,1,2,3].map(i=><div className="ar-load-row" key={i}><i/><span/></div>)}</div>
  </div>;
}
