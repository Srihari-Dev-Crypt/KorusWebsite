import { requireAdmin } from "../../../lib/auth/admin";
import { PrivateMode } from "../record-buttons";
export const metadata = { title: "Archive access | KORUS" };
export default async function Access() {
  const db = await requireAdmin();
  const { data, error } = await db
    .from("archive_settings")
    .select("private_mode")
    .eq("id", 1)
    .single();
  return (
    <>
      <header className="ka-heading">
        <div>
          <h1>Archive access</h1>
          <p>Control who can browse published records.</p>
        </div>
      </header>
      <section className="ka-box">
        {error ? (
          <p>Access settings are unavailable.</p>
        ) : (
          <PrivateMode enabled={data.private_mode} />
        )}
      </section>
    </>
  );
}
