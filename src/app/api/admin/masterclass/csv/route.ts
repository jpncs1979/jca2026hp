import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { isCurrentUserAdmin } from "@/lib/is-current-user-admin";
import { MASTERCLASS_32 } from "@/lib/masterclass-32";
import {
  MASTERCLASS_APPLICATION_COLS,
  buildMasterclassCsv,
  type MasterclassApplication,
} from "@/lib/masterclass-applications";

export async function GET() {
  if (!(await isCurrentUserAdmin())) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }
  const { data, error } = await createAdminClient()
    .from("masterclass_applications")
    .select(MASTERCLASS_APPLICATION_COLS)
    .eq("event_slug", MASTERCLASS_32.slug)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[masterclass csv]", error);
    return NextResponse.json({ error: "データの取得に失敗しました。" }, { status: 500 });
  }
  return new NextResponse("﻿" + buildMasterclassCsv((data ?? []) as MasterclassApplication[]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${MASTERCLASS_32.slug}_audit.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
