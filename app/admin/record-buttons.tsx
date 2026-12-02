"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  changeTrash,
  mergeRecords,
  recordVersion,
  updateAccess,
} from "./actions";
import { Picker } from "./picker";
import type { Entity, Option } from "../../lib/admin/schema";
export function TrashButton({
  entity,
  id,
  stamp,
  restore = false,
}: {
  entity: Entity;
  id: string;
  stamp: string;
  restore?: boolean;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <div>
      <button
        disabled={busy}
        className="ka-link"
        onClick={async () => {
          if (
            !confirm(
              restore
                ? "Restore this archive record?"
                : "Move this record to Trash?",
            )
          )
            return;
          setBusy(true);
          try {
            const err = await changeTrash(entity, id, stamp, restore);
            setMessage(err);
            if (!err) router.refresh();
          } catch {
            setMessage("Request failed. Try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {restore ? "Restore" : "Move to trash"}
      </button>
      {message && <small role="alert">{message}</small>}
    </div>
  );
}
export function PrivateMode({ enabled }: { enabled: boolean }) {
  const [message, set] = useState("");
  const [busy, pending] = useState(false);
  const router = useRouter();
  return (
    <>
      <p>
        Archive access is currently{" "}
        <strong>{enabled ? "members only" : "public"}</strong>.
      </p>
      <button
        disabled={busy}
        className="ka-secondary"
        onClick={async () => {
          if (!confirm("Apply this access change for all visitors?")) return;
          pending(true);
          try {
            set((await updateAccess(!enabled)) || "Access updated.");
            router.refresh();
          } catch {
            set("Could not update access.");
          } finally {
            pending(false);
          }
        }}
      >
        {enabled ? "Allow public viewing" : "Require member sign-in"}
      </button>
      <p role="status">{message}</p>
    </>
  );
}
export function Merge({ source, stamp }: { source: string; stamp: string }) {
  const [target, set] = useState<(Option & { version: string }) | null>(null);
  const [message, notify] = useState("");
  const [busy, pending] = useState(false);
  const router = useRouter();
  return (
    <details className="ka-box">
      <summary>Merge duplicate performer</summary>
      <p>
        Move this performer’s credits and memberships to another profile. Review
        both identifiers before confirming.
      </p>
      <Picker
        entity="performers"
        label="Retained performer"
        omit={[source]}
        choose={async (o) => {
          set(null);
          const v = await recordVersion(o.id);
          if (v) set({ ...o, version: v });
        }}
      />
      {target && (
        <>
          <p>
            {target.name} · {target.id}
          </p>
          <button
            type="button"
            className="ka-secondary"
            disabled={busy}
            onClick={async () => {
              if (!confirm("Merge this profile into " + target.name + "?"))
                return;
              pending(true);
              try {
                const err = await mergeRecords(
                  source,
                  target.id,
                  stamp,
                  target.version,
                );
                if (err) notify(err);
                else router.push("/admin/edit/performers/" + target.id);
              } finally {
                pending(false);
              }
            }}
          >
            Confirm merge
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </details>
  );
}
