"use client";
import { useEffect, useId, useState } from "react";
import { lookup } from "./actions";
import type { Entity, Option } from "../../lib/admin/schema";
export function Picker({
  entity,
  label,
  choose,
  omit = [],
  resetKey = "",
}: {
  entity: Entity;
  label: string;
  choose: (o: Option) => void;
  omit?: string[];
  resetKey?: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Option[]>([]);
  const [status, setStatus] = useState("");
  const field = useId();
  useEffect(() => {
    setQuery("");
    setOpen(false);
  }, [resetKey]);
  useEffect(() => {
    if (!open) return;
    let active = true;
    setStatus("Searching…");
    const timer = setTimeout(() => {
      lookup(entity, query)
        .then((rows) => {
          if (active) {
            setData(rows);
            setStatus("");
          }
        })
        .catch(() => {
          if (active) setStatus("Search is unavailable.");
        });
    }, 220);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, entity, open]);
  return (
    <div
      className="ka-picker"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <label htmlFor={field}>{label}</label>
      <input
        id={field}
        value={query}
        autoComplete="off"
        maxLength={160}
        placeholder={"Search " + entity + "…"}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
        }}
      />
      {open && (
        <div className="ka-options">
          {status ? (
            <small>{status}</small>
          ) : !data.filter((o) => !omit.includes(o.id)).length ? (
            <small>No matching records</small>
          ) : (
            data
              .filter((o) => !omit.includes(o.id))
              .map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    choose(o);
                    setOpen(false);
                    setQuery("");
                  }}
                >
                  {o.name}
                  <small>{o.date || o.id.slice(0, 8)}</small>
                </button>
              ))
          )}
        </div>
      )}
    </div>
  );
}
