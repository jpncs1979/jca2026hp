/**
 * マスタークラス一覧データ（イベントページ用）
 */

import { MASTERCLASS_31 } from "@/lib/masterclass-31";
import { MASTERCLASS_32 } from "@/lib/masterclass-32";

export interface MasterclassSummary {
  slug: string;
  title: string;
  description: string;
  period: string;
  venue: string;
  status: "申込受付中" | "聴講受付中" | "準備中" | "終了" | "中止";
  /** 詳細（紹介）ページ */
  href: string;
}

export const masterclasses: MasterclassSummary[] = [
  {
    slug: MASTERCLASS_32.slug,
    title: MASTERCLASS_32.title,
    description: MASTERCLASS_32.summary,
    period: MASTERCLASS_32.period,
    venue: MASTERCLASS_32.listVenue,
    status: MASTERCLASS_32.status,
    href: MASTERCLASS_32.href,
  },
  {
    slug: MASTERCLASS_31.slug,
    title: MASTERCLASS_31.title,
    description: MASTERCLASS_31.summary,
    period: MASTERCLASS_31.period,
    venue: MASTERCLASS_31.venue,
    status: MASTERCLASS_31.status,
    href: MASTERCLASS_31.href,
  },
];
