/** マスタークラスの聴講申込：人数・聴講料の計算と一覧用の型 */

export const MASTERCLASS_GENERAL_FEE = 1000;
export const MASTERCLASS_MAX_PEOPLE = 5;

export const MASTERCLASS_APPLICATION_COLS =
  "id, name, kana, email, member_number, member_count, general_count, fee, note, office_memo, created_at";

export type MasterclassApplication = {
  id: string;
  name: string;
  kana: string | null;
  email: string;
  member_number: string | null;
  member_count: number;
  general_count: number;
  fee: number;
  note: string | null;
  office_memo: string | null;
  created_at: string;
};

export function masterclassFee(generalCount: number): number {
  return generalCount * MASTERCLASS_GENERAL_FEE;
}

/** 例: 会員1名・一般1名 */
export function masterclassPeopleLabel(memberCount: number, generalCount: number): string {
  return [
    memberCount > 0 ? `会員${memberCount}名` : "",
    generalCount > 0 ? `一般${generalCount}名` : "",
  ]
    .filter(Boolean)
    .join("・");
}

export function masterclassTotals(
  rows: Pick<MasterclassApplication, "member_count" | "general_count" | "fee">[]
) {
  return rows.reduce(
    (t, r) => ({
      member: t.member + r.member_count,
      general: t.general + r.general_count,
      fee: t.fee + r.fee,
    }),
    { member: 0, general: 0, fee: 0 }
  );
}

/** Excel が数式として実行しないよう、= + - @ などで始まる値の先頭に ' を付ける */
function csvEscape(v: string | number): string {
  const s = String(v);
  const safe = typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function masterclassDateLabel(iso: string): string {
  return new Date(iso).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function buildMasterclassCsv(rows: MasterclassApplication[]): string {
  const t = masterclassTotals(rows);
  const lines: (string | number)[][] = [
    [
      "申込日時",
      "氏名",
      "ふりがな",
      "会員番号",
      "会員人数",
      "一般人数",
      "合計人数",
      "当日集金額",
      "メール",
      "ご連絡など",
      "事務局メモ",
    ],
    ...rows.map((r) => [
      masterclassDateLabel(r.created_at),
      r.name,
      r.kana ?? "",
      r.member_number ?? "",
      r.member_count,
      r.general_count,
      r.member_count + r.general_count,
      r.fee,
      r.email,
      r.note ?? "",
      r.office_memo ?? "",
    ]),
    ["合計", `${rows.length}件`, "", "", t.member, t.general, t.member + t.general, t.fee, "", "", ""],
  ];
  return lines.map((l) => l.map(csvEscape).join(",")).join("\r\n");
}
