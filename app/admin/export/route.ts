import { NextRequest } from "next/server";
import Papa from "papaparse";
import { requireAdmin } from "../../../lib/auth/admin";
import { csvHeader, spreadsheetCell } from "../../../lib/admin/csv";

type Credit = {
  performer_id: string;
  instrument: string | null;
  participant_roles: { role_id: string }[];
};
type Item = {
  id: string;
  event_id: string;
  events: { event_date: string };
  title: string;
  department: string;
  crew_id: string | null;
  dance_style: string;
  notes: string;
  published: boolean;
  performance_participants: Credit[];
  performance_songs: { song_id: string }[];
};
export async function GET(req: NextRequest) {
  const db = await requireAdmin();
  const excel = req.nextUrl.searchParams.get("format") === "xlsx";
  async function* pages(table: string, fields: string, active = false) {
    for (let offset = 0; ; offset += 500) {
      let query = db
        .from(table)
        .select(fields)
        .order("id")
        .range(offset, offset + 499);
      if (active) query = query.is("deleted_at", null);
      const { data, error } = await query;
      if (error) throw new Error("Export unavailable.");
      const rows = (data || []) as unknown as Record<string, unknown>[];
      yield rows;
      if (rows.length < 500) break;
    }
  }
  const date = new Date().toISOString().slice(0, 10);
  const headers = {
    "Content-Type": excel
      ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      : "text/csv; charset=utf-8",
    "Content-Disposition":
      "attachment; filename=korus-archive-" +
      date +
      "." +
      (excel ? "xlsx" : "csv"),
    "Cache-Control": "private,no-store",
  };
  if (!excel) {
    const enc = new TextEncoder();
    async function* chunks() {
      yield csvHeader.join(",") + "\r\n";
      for await (const group of pages(
        "performances",
        "*,events(event_date),performance_participants(performer_id,instrument,participant_roles(role_id)),performance_songs(song_id)",
        true,
      )) {
        const lines = (group as unknown as Item[]).flatMap((p) =>
          p.performance_participants.map((c) =>
            [
              p.id,
              p.title,
              p.department,
              p.event_id,
              p.events.event_date,
              c.performer_id,
              c.participant_roles.map((r) => r.role_id).join("|"),
              c.instrument,
              p.crew_id,
              p.dance_style,
              p.performance_songs.map((s) => s.song_id).join("|"),
              p.notes,
              p.published,
            ].map(spreadsheetCell),
          ),
        );
        if (lines.length) yield Papa.unparse(lines) + "\r\n";
      }
    }
    const chunksIt = chunks();
    return new Response(
      new ReadableStream({
        async pull(ctrl) {
          try {
            const next = await chunksIt.next();
            if (next.done) ctrl.close();
            else ctrl.enqueue(enc.encode(next.value));
          } catch (e) {
            ctrl.error(e);
          }
        },
        async cancel() {
          await chunksIt.return(undefined);
        },
      }),
      { headers },
    );
  }
  const { default: write } = await import("write-excel-file/universal-single-thread");
  const book: {sheet:string, data:import("write-excel-file/universal-single-thread").Row[]}[] = [];
  const tables = [
    "events",
    "performers",
    "performances",
    "crews",
    "songs",
    "roles",
    "crew_memberships",
    "performance_participants",
    "participant_roles",
    "performance_songs",
  ];
  for (const table of tables) {
    const sheet: typeof book[number]["data"] = [];
    book.push({sheet:table,data:sheet});
    let fields: string[] = [];
    const composite =
      table === "participant_roles"
        ? ["participant_id", "role_id"]
        : table === "performance_songs"
          ? ["performance_id", "song_id"]
          : null;
    async function* joinPages() {
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await db
          .from(table)
          .select("*")
          .order(composite![0])
          .order(composite![1])
          .range(offset, offset + 499);
        if (error) throw new Error("Export unavailable.");
        yield data || [];
        if (!data || data.length < 500) break;
      }
    }
    for await (const group of composite ? joinPages() : pages(table, "*")) {
      for (const row of group) {
        if (!fields.length) {
          fields = Object.keys(row);
          sheet.push(fields.map(value => ({value,fontWeight:"bold"})));
        }
        sheet.push(
          fields.map((k) =>
            spreadsheetCell(
              typeof row[k] === "object" && row[k] !== null
                ? JSON.stringify(row[k])
                : row[k],
            ),
          ),
        );
      }
    }
  }
  const buf = await write(book).toArrayBuffer();
  return new Response(new Uint8Array(buf), { headers });
}
