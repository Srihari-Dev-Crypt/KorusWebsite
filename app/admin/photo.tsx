"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
export function Photo({ id, stamp }: { id: string; stamp: string }) {
  const [status, set] = useState("");
  const [busy, pending] = useState(false);
  const router = useRouter();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("id", id);
    form.set("stamp", stamp);
    pending(true);
    try {
      const response = await fetch("/admin/photo", {
        method: "POST",
        body: form,
      });
      set(
        response.ok
          ? "Photo updated."
          : "Upload failed. Check the image size and reload if the record changed.",
      );
      if (response.ok) router.refresh();
    } catch {
      set("Upload failed.");
    } finally {
      pending(false);
    }
  }
  return (
    <details className="ka-box">
      <summary>Update profile photograph</summary>
      <form className="ka-stack" onSubmit={submit}>
        <label>
          JPEG, PNG or WebP · up to 3 MB
          <input
            name="image"
            required
            type="file"
            accept="image/webp,image/jpeg,image/png"
          />
        </label>
        <button disabled={busy} className="ka-secondary">
          {busy ? "Uploading…" : "Upload photograph"}
        </button>
        <p role="status">{status}</p>
      </form>
    </details>
  );
}
