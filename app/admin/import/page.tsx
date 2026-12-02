import { ImportPanel } from "./panel";
export const metadata = { title: "Import & export | KORUS" };
export default function ImportPage() {
  return (
    <>
      <header className="ka-heading">
        <div>
          <h1>Import & export</h1>
          <p>Review performance credits before adding them to the archive.</p>
        </div>
      </header>
      <ImportPanel />
      <section className="ka-box ka-stack">
        <h2>Export archive</h2>
        <p>
          Download performance credits as CSV, or an Excel workbook containing
          the archive tables and associations.
        </p>
        <div className="ka-inline">
          <a className="ka-secondary" href="/admin/export?format=csv">
            Download CSV
          </a>
          <a className="ka-secondary" href="/admin/export?format=xlsx">
            Download Excel
          </a>
        </div>
      </section>
    </>
  );
}
