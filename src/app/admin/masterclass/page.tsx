import { createAdminClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download } from "lucide-react";
import {
  MASTERCLASS_AUDIT_EVENTS,
  findMasterclassAuditEvent,
} from "@/lib/masterclass-audit-events";
import { MasterclassSelect } from "./MasterclassSelect";
import {
  MASTERCLASS_APPLICATION_COLS,
  masterclassDateLabel,
  masterclassTotals,
  type MasterclassApplication,
} from "@/lib/masterclass-applications";

export const dynamic = "force-dynamic";

async function fetchApplications(slug: string): Promise<{
  rows: MasterclassApplication[];
  counts: Record<string, number>;
  error: string | null;
}> {
  try {
    const admin = createAdminClient();
    const [list, all] = await Promise.all([
      admin
        .from("masterclass_applications")
        .select(MASTERCLASS_APPLICATION_COLS)
        .eq("event_slug", slug)
        .order("created_at", { ascending: false }),
      admin.from("masterclass_applications").select("event_slug"),
    ]);
    const error = list.error ?? all.error;
    if (error) return { rows: [], counts: {}, error: error.message };
    const counts: Record<string, number> = {};
    for (const r of (all.data ?? []) as { event_slug: string }[]) {
      counts[r.event_slug] = (counts[r.event_slug] ?? 0) + 1;
    }
    return { rows: (list.data ?? []) as MasterclassApplication[], counts, error: null };
  } catch (e) {
    return { rows: [], counts: {}, error: e instanceof Error ? e.message : String(e) };
  }
}

export default async function AdminMasterclassPage({
  searchParams,
}: {
  searchParams: Promise<{ mc?: string }>;
}) {
  const mc = findMasterclassAuditEvent((await searchParams).mc) ?? MASTERCLASS_AUDIT_EVENTS[0];
  const { rows, counts, error } = await fetchApplications(mc.slug);
  const options = MASTERCLASS_AUDIT_EVENTS.map((e) => ({
    slug: e.slug,
    label: `${e.title}（${e.instructor.nameJa}・${e.dateLabel}）${counts[e.slug] ?? 0}件`,
  }));
  const t = masterclassTotals(rows);
  const summary = [
    { label: "申込", value: `${rows.length}件` },
    { label: "合計人数", value: `${t.member + t.general}名` },
    { label: "会員／一般", value: `${t.member}名／${t.general}名` },
    { label: "当日の集金予定", value: `${t.fee.toLocaleString("ja-JP")}円` },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold text-navy">マスタークラス申込</h1>
        <MasterclassSelect options={options} value={mc.slug} />
        <p className="text-muted-foreground">
          {mc.title}（{mc.instructor.nameJa}・{mc.period}）聴講
        </p>
      </div>

      {error ? (
        <p className="py-8 text-center text-destructive">読み込みに失敗しました：{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {summary.map((s) => (
              <Card key={s.label}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {s.label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-navy">{s.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>聴講申込一覧</CardTitle>
              <a
                href={`/api/admin/masterclass/csv?mc=${encodeURIComponent(mc.slug)}`}
                download
                className="inline-flex items-center gap-2 rounded-md border border-input px-3 py-2 text-sm hover:bg-muted"
              >
                <Download className="size-4" />
                申込一覧CSV
              </a>
            </CardHeader>
            <CardContent>
              {rows.length === 0 ? (
                <p className="py-8 text-center text-muted-foreground">申込データがありません</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>氏名</TableHead>
                      <TableHead>会員番号</TableHead>
                      <TableHead>会員</TableHead>
                      <TableHead>一般</TableHead>
                      <TableHead>当日集金</TableHead>
                      <TableHead>連絡・メモ</TableHead>
                      <TableHead>申込日時</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">
                          {r.name}
                          {r.kana ? (
                            <div className="text-xs text-muted-foreground">{r.kana}</div>
                          ) : null}
                          <div className="text-xs text-muted-foreground">{r.email}</div>
                        </TableCell>
                        <TableCell>{r.member_number || "—"}</TableCell>
                        <TableCell className="whitespace-nowrap">{r.member_count}名</TableCell>
                        <TableCell className="whitespace-nowrap">{r.general_count}名</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {r.fee.toLocaleString("ja-JP")}円
                        </TableCell>
                        <TableCell className="max-w-sm whitespace-pre-wrap text-sm">
                          {r.note || (r.office_memo ? "" : "—")}
                          {r.office_memo ? (
                            <div className="text-xs text-muted-foreground">
                              事務局：{r.office_memo}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {masterclassDateLabel(r.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
