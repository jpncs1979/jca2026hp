/**
 * 聴講申込フォームを使うマスタークラスの一覧（新しい回が先頭）。
 *
 * 次の回を追加するとき:
 *   1. src/lib/masterclass-NN.ts を作る（下の MasterclassAuditEvent の項目を入れる）
 *   2. このリストの先頭に追加する
 *   3. 案内ページで <AuditForm apiPath={mc.auditApiPath} formId={mc.slug} /> を置く
 * これで申込の受付・メール・管理サイト（/admin/masterclass）の切り替えが自動で使える。
 */

import { MASTERCLASS_32 } from "@/lib/masterclass-32";

export type MasterclassAuditEvent = {
  slug: string;
  title: string;
  instructor: { nameJa: string; title: string };
  period: string;
  dateLabel: string;
  timeLabel: string;
  openTime: string;
  venue: string;
  venueAddress: string;
  applyEmail: string;
  auditPaymentNote: string;
  /** この時刻（日本時間で書く）以降は受け付けない */
  auditCloseAt: string;
  /** 事務局への通知メールの件名に付ける短い名前（例: MC32） */
  mailTag: string;
};

export const MASTERCLASS_AUDIT_EVENTS: readonly MasterclassAuditEvent[] = [MASTERCLASS_32];

export function masterclassAuditApiPath(slug: string): string {
  return `/api/events/masterclass/${slug}/audit`;
}

export function findMasterclassAuditEvent(slug: string | null | undefined) {
  return MASTERCLASS_AUDIT_EVENTS.find((e) => e.slug === slug) ?? null;
}
