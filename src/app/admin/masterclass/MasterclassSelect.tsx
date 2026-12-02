"use client";

import { useRouter } from "next/navigation";

type Option = { slug: string; label: string };

/** 表示するマスタークラスの回を切り替える */
export function MasterclassSelect({ options, value }: { options: Option[]; value: string }) {
  const router = useRouter();
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-medium text-navy">表示する回</span>
      <select
        value={value}
        onChange={(e) => router.push(`/admin/masterclass?mc=${encodeURIComponent(e.target.value)}`)}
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
