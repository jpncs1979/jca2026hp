"use client";

import { useRouter } from "next/navigation";

type Option = { slug: string; label: string };

/** 表示するコンクールを切り替える（マスタークラス申込の「表示する回」と同じ形） */
export function CompetitionSelect({ options, value }: { options: Option[]; value: string }) {
  const router = useRouter();
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-medium text-navy">表示するコンクール</span>
      <select
        value={value}
        onChange={(e) => router.push(`/admin/competitions?c=${encodeURIComponent(e.target.value)}`)}
        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
      >
        {options.map((o) => (
          <option key={o.slug} value={o.slug}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
