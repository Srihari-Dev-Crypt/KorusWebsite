import { NextRequest } from "next/server";
import { requireAdmin } from "../../../lib/auth/admin";
import { csvHeader } from "../../../lib/admin/csv";
export async function GET(req: NextRequest) {
  await requireAdmin();
  const dept =
    req.nextUrl.searchParams.get("department") === "dance" ? "dance" : "music";
  return new Response(csvHeader.join(",") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        "attachment; filename=korus-" + dept + "-template.csv",
      "Cache-Control": "private,no-store",
    },
  });
}
