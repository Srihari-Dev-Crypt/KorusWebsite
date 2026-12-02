"use client";
import { useState } from "react";
import { processCsv } from "./actions";
export function ImportPanel() {
  const [csv, setCsv] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof processCsv>
  > | null>(null);
  async function validate(commit: boolean) {
    if (
      commit &&
      !confirm("Commit all validated performances in one transaction?")
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      const res = await processCsv(csv, commit);
      setResult(res);
      if (res.committed) setCsv("");
    } catch {
      setResult(null);
      setMessage("Could not process this import. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ka-box ka-stack">
      <h2>Import performance credits</h2>
      <p>
        Use one row per performer. Repeat a performance key for shared credits
        and separate roles or songs with |. Enter existing UUIDs or exact names.
        Include the date to distinguish events with the same name.
      </p>
      <div className="ka-inline">
        <a className="ka-link" href="/admin/template?department=music">
          Music CSV template
        </a>
        <a className="ka-link" href="/admin/template?department=dance">
          Dance CSV template
        </a>
      </div>
      <label>
        Choose CSV · 250 rows or 200 KB maximum
        <input
          type="file"
          accept=".csv,text/csv"
          disabled={busy}
          onChange={async (e) => {
            setResult(null);
            setMessage("");
            setCsv("");
            const f = e.target.files?.[0];
            if (f) {
              if (f.size > 200000) {
                setMessage("File exceeds 200 KB.");
                return;
              }
              setCsv(await f.text());
            }
          }}
        />
      </label>
      {message && <p role="status">{message}</p>}
      <button
        className="ka-secondary"
        disabled={!csv || busy}
        onClick={() => validate(false)}
      >
        {busy ? "Processing…" : "Preview and validate"}
      </button>
      {result && (
        <div role="status" className="ka-stack">
          <strong>
            {result.committed ? "Import complete" : "Import preview"} ·{" "}
            {result.rows} participant rows / {result.count} performances
          </strong>
          {result.errors.length ? (
            <ul>
              {result.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          ) : (
            <>
              <ol>
                {result.titles.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ol>
              {!result.committed && (
                <button
                  className="ka-primary"
                  disabled={busy}
                  onClick={() => validate(true)}
                >
                  Confirm import
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
