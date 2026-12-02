import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { isCurrentUserAdmin } from "@/lib/is-current-user-admin";
import { findMasterclassAuditEvent } from "@/lib/masterclass-audit-events";
import {
  MASTERCLASS_APPLICATION_COLS,
  buildMasterclassCsv,
  type MasterclassApplication,
} from "@/lib/masterclass-applications";

export async function GET(request: Request) {
  if (!(await isCurrentUserAdmin())) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }
  const mc = findMasterclassAuditEvent(new URL(request.url).searchParams.get("mc"));
  if (!mc) {
    return NextResponse.json({ error: "マスタークラスが見つかりません。" }, { status: 404 });
  }
  const { data, error } = await createAdminClient()
    .from("masterclass_applications")
    .select(MASTERCLASS_APPLICATION_COLS)
    .eq("event_slug", mc.slug)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[masterclass csv]", error);
    return NextResponse.json({ error: "データの取得に失敗しました。" }, { status: 500 });
  }
  return new NextResponse("﻿" + buildMasterclassCsv((data ?? []) as MasterclassApplication[]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${mc.slug}_audit.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
