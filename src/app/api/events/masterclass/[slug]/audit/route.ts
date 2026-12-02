import { NextResponse } from "next/server";
import { findMasterclassAuditEvent } from "@/lib/masterclass-audit-events";
import { handleMasterclassAudit } from "@/lib/masterclass-audit-handler";

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(request: Request, context: RouteContext) {
  const mc = findMasterclassAuditEvent((await context.params).slug);
  if (!mc) {
    return NextResponse.json({ error: "このマスタークラスの申込は受け付けていません。" }, { status: 404 });
  }
  return handleMasterclassAudit(request, mc);
}
