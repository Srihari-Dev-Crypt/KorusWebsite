"use client";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  payload,
  payloads,
  type Draft,
  type Entity,
  type Credit,
  type Option,
} from "../../lib/admin/schema";
import { save, lookup, crewRoster } from "./actions";
import { Picker } from "./picker";
export function Editor({
  entity,
  id,
  stamp,
  initial,
}: {
  entity: Entity;
  id: string | null;
  stamp: string | null;
  initial: Draft;
}) {
  const [d, setDraft] = useState<Draft>(initial);
  const [busy, setBusy] = useState(false);
  const [status, notify] = useState("");
  const [inlineName, setName] = useState("");
  const [duplicates, setDuplicates] = useState<Option[]>([]);
  const router = useRouter();
  const [editingVersion] = useState(stamp);
  const [original] = useState(initial);
  const stale = editingVersion !== stamp;
  const dirty = JSON.stringify(d) !== JSON.stringify(original);
  useEffect(() => {
    if (!dirty || busy) return;
    const before = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest("a[href]");
      if (a && !confirm("Leave this form and discard your changes?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", before);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", before);
      document.removeEventListener("click", click, true);
    };
  }, [dirty, busy]);
  useEffect(() => {
    let live = true;
    if (entity !== "performers" || d.name.trim().length < 2) {
      setDuplicates([]);
      return;
    }
    const timer = setTimeout(() => {
      lookup(entity, d.name.trim())
        .then((rows) => {
          if (live) setDuplicates(rows.filter((r) => r.id !== id));
        })
        .catch(() => {});
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [entity, d.name, id]);
  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((old) => ({ ...old, [key]: value }));
  }
  function credit(index: number, change: Partial<Credit>) {
    setDraft((old) => ({
      ...old,
      credits: old.credits.map((c, i) =>
        i === index ? { ...c, ...change } : c,
      ),
    }));
  }
  function addPerformer(p: Option) {
    setDraft((old) =>
      old.credits.some((c) => c.performer_id === p.id)
        ? old
        : {
            ...old,
            credits: [
              ...old.credits,
              { performer_id: p.id, name: p.name, instrument: "", roles: [] },
            ],
          },
    );
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const input = payload(entity, d);
    const checked = payloads[entity].safeParse(input);
    if (!checked.success) {
      notify(
        checked.error.issues
          .map((i) => i.path.join(".") + " • " + i.message)
          .slice(0, 3)
          .join(" / "),
      );
      return;
    }
    setBusy(true);
    notify("");
    try {
      const result = await save(entity, input, id, editingVersion);
      if (result.error) {
        notify(result.error);
        setBusy(false);
      } else {
        router.push("/admin?type=" + entity + "&saved=1&published=" + String(d.published));
        router.refresh();
      }
    } catch {
      notify("Could not save. Your changes are still here.");
      setBusy(false);
    }
  }
  function input(
    key:
      "name" | "event_date" | "venue" | "category" | "artist" | "dance_style",
    label: string,
    required = false,
    type = "text",
  ) {
    return (
      <label>
        {label}
        <input
          type={type}
          required={required}
          maxLength={160}
          value={d[key]}
          onChange={(e) => change(key, e.target.value)}
        />
      </label>
    );
  }
  function textInput(key: "notes" | "description", label: string) {
    return (
      <label>
        {label}
        <textarea
          rows={3}
          maxLength={2000}
          value={d[key]}
          onChange={(e) => change(key, e.target.value)}
        />
      </label>
    );
  }
  function chips(values: Option[], remove: (id: string) => void) {
    return (
      <div className="ka-chips">
        {values.map((o) => (
          <button
            type="button"
            key={o.id}
            onClick={() => remove(o.id)}
            aria-label={"Remove " + o.name}
          >
            {o.name} ×
          </button>
        ))}
      </div>
    );
  }
  return (
    <form className="ka-form ka-stack" onSubmit={submit}>
      {stale && (
        <p className="ka-note" role="alert">
          Another administrator changed this record. Your edits are preserved
          here. Copy any needed changes and reload to edit the latest version.
        </p>
      )}
      <fieldset disabled={busy} className="ka-stack">
        {input(
          "name",
          entity === "performances" ? "Performance title" : "Name",
          true,
        )}
        {duplicates.length > 0 && (
          <p className="ka-note">
            Similar names already in the archive:{" "}
            {duplicates
              .slice(0, 5)
              .map((o) => o.name + " (" + o.id.slice(0, 8) + ")")
              .join(", ")}
            . Check these identities before saving.
          </p>
        )}
        {entity === "performers" && (
          <div>
            <span>Departments</span>
            <div className="ka-checks">
              {(["music", "dance"] as const).map((t) => (
                <label key={t}>
                  <input
                    type="checkbox"
                    checked={d.departments.includes(t)}
                    onChange={(e) =>
                      change(
                        "departments",
                        e.target.checked
                          ? [...d.departments, t]
                          : d.departments.filter((x) => x !== t),
                      )
                    }
                  />
                  {t}
                </label>
              ))}
            </div>
          </div>
        )}
        {entity === "events" && (
          <>
            {input("event_date", "Event date (optional)", false, "date")}
            {input("category", "Category", true)}
            {input("venue", "Venue")}
            {textInput("description", "Event description")}
          </>
        )}
        {entity === "songs" && input("artist", "Recording artist")}
        {entity === "crews" && (
          <>
            {textInput("description", "About this crew")}
            <Picker
              label="Add membership period"
              entity="performers"
              choose={(o) =>
                change("members", [
                  ...d.members,
                  { performer: o, joined_on: "", left_on: "" },
                ])
              }
            />
            {d.members.map((m, i) => (
              <section className="ka-box ka-stack" key={i}>
                <strong>{m.performer.name}</strong>
                <div className="ka-columns">
                  {(["joined_on", "left_on"] as const).map((k) => (
                    <label key={k}>
                      {k === "joined_on" ? "Joined on" : "Left on (optional)"}
                      <input
                        type="date"
                        required={k === "joined_on"}
                        value={m[k]}
                        onChange={(e) =>
                          change(
                            "members",
                            d.members.map((item, n) =>
                              n === i ? { ...item, [k]: e.target.value } : item,
                            ),
                          )
                        }
                      />
                    </label>
                  ))}
                </div>
                <button
                  className="ka-link"
                  type="button"
                  onClick={() =>
                    change(
                      "members",
                      d.members.filter((_, n) => n !== i),
                    )
                  }
                >
                  Remove membership period
                </button>
              </section>
            ))}
          </>
        )}
        {entity === "performances" && (
          <>
            <label>
              Department
              <select
                value={d.department}
                onChange={(e) =>
                  change("department", e.target.value as Draft["department"])
                }
              >
                <option value="music">Music</option>
                <option value="dance">Dance</option>
              </select>
            </label>
            <Picker
              label={
                d.event ? "Change event · " + d.event.name : "Select event"
              }
              entity="events"
              choose={(o) => change("event", o)}
            />
            {d.department === "dance" && (
              <>
                {input("dance_style", "Dance style")}
                <Picker
                  label={
                    d.crew
                      ? "Change crew · " + d.crew.name
                      : "Select crew (optional)"
                  }
                  entity="crews"
                  choose={(o) => change("crew", o)}
                />
                {d.crew && (
                  <div className="ka-inline">
                    <button
                      type="button"
                      className="ka-secondary"
                      disabled={!d.event?.date}
                      onClick={async () => {
                        try {
                          const members = await crewRoster(
                            d.crew!.id,
                            d.event!.date!,
                          );
                          members.forEach(addPerformer);
                          notify(
                            members.length +
                              " members found on the event date.",
                          );
                        } catch {
                          notify("Could not load roster.");
                        }
                      }}
                    >
                      Add crew members for event date
                    </button>
                    <button
                      className="ka-link"
                      type="button"
                      onClick={() => change("crew", null)}
                    >
                      Clear crew
                    </button>
                  </div>
                )}
              </>
            )}
            <Picker
              entity="performers"
              label="Add performer"
              omit={d.credits.map((c) => c.performer_id || "")}
              choose={addPerformer}
            />
            <details className="ka-box">
              <summary>Create a performer here</summary>
              <label>
                New performer’s full name
                <input
                  value={inlineName}
                  maxLength={160}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="ka-secondary"
                disabled={!inlineName.trim()}
                onClick={async () => {
                  const name = inlineName.trim();
                  const similar = await lookup("performers", name);
                  if (
                    similar.length &&
                    !confirm(
                      "Similar performers exist: " +
                        similar
                          .map((p) => p.name + " · " + p.id.slice(0, 8))
                          .join(", ") +
                        ". Create a separate identity?",
                    )
                  )
                    return;
                  setDraft((old) => ({
                    ...old,
                    credits: [
                      ...old.credits,
                      { name, instrument: "", roles: [] },
                    ],
                  }));
                  setName("");
                }}
              >
                Add to performance
              </button>
            </details>
            {d.credits.map((c, i) => (
              <section className="ka-box ka-stack" key={i}>
                <div className="ka-between">
                  <strong>{c.name}</strong>
                  <button
                    className="ka-link"
                    type="button"
                    onClick={() =>
                      change(
                        "credits",
                        d.credits.filter((_, n) => n !== i),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
                {d.department === "music" && (
                  <>
                    <label>
                      Instrument
                      <input
                        value={c.instrument}
                        maxLength={160}
                        onChange={(e) =>
                          credit(i, { instrument: e.target.value })
                        }
                      />
                    </label>
                    <label>Crew / group (optional)<input value={c.crew_label || ''} maxLength={180} onChange={e=>credit(i,{crew_label:e.target.value})}/></label>
                    <Picker
                      label="Add role"
                      entity="roles"
                      omit={c.roles.map((r) => r.id)}
                      choose={(o) => credit(i, { roles: [...c.roles, o] })}
                    />
                    {chips(c.roles, (id) =>
                      credit(i, { roles: c.roles.filter((r) => r.id !== id) }),
                    )}
                  </>
                )}
              </section>
            ))}
            <Picker
              label="Add song"
              entity="songs"
              omit={d.songs.map((s) => s.id)}
              choose={(o) => change("songs", [...d.songs, o])}
            />
            {chips(d.songs, (id) =>
              change(
                "songs",
                d.songs.filter((s) => s.id !== id),
              ),
            )}
            {textInput("notes", "Performance notes")}
          </>
        )}
        <label className="ka-check">
          <input
            type="checkbox"
            checked={d.published}
            onChange={(e) => change("published", e.target.checked)}
          />
          Published in the archive
        </label>
        {status && (
          <p role="status" className="ka-note">
            {status}
          </p>
        )}
        <div className="ka-inline">
          <button className="ka-primary" disabled={stale}>
            {busy ? "Saving…" : d.published ? "Save and publish" : "Save draft"}
          </button>
          <Link href={"/admin?type=" + entity}>Cancel</Link>
        </div>
      </fieldset>
    </form>
  );
}

