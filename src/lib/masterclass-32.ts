/**
 * 第32回クラリネットマスタークラス（セシリア・カン）
 */

export const MASTERCLASS_32 = {
  slug: "masterclass-32",
  href: "/events/masterclass-32",
  title: "第32回クラリネットマスタークラス",
  instructor: {
    nameJa: "セシリア・カン",
    nameEn: "Cecilia Kang",
    title: "国際クラリネット協会（ICA）次期会長／インディアナ大学 クラリネット科准教授",
    photo: "/images/masterclass/kang-cecilia.jpg",
    /** 空なら表示しない */
    photoCredit: "",
  },
  lead:
    "国際クラリネット協会（ICA）次期会長で、インディアナ大学准教授のセシリア・カン氏が、ClarinetFest® 2029 日本開催に向けた視察のため来日されます。この機会に、マスタークラスを開催します。聴講受付中。",
  profile: [
    "国際的に高い評価を受けるクラリネット奏者、教育者、研究者、芸術企画者。その演奏は「幻想的な音色」「力みのない自然な演奏」と称賛されている。ソリスト、室内楽奏者、オーケストラ奏者として世界各地で活躍し、ベルリン・フィルハーモニー管弦楽団やセント・ローレンス弦楽四重奏団のメンバーとも共演。カナダ音楽コンクール、カナダ芸術評議会などから数々の栄誉を受けている。",
    "教育活動にも精力的に取り組み、ミラノ音楽院（イタリア）、ペンデレツキ音楽アカデミー（ポーランド）、中央音楽学院（中国・北京）、延世大学校（韓国）、イーストマン音楽学校（米国）など、世界の著名な教育機関で100回以上のマスタークラスを開催。",
    "ClarinetFest®やミッドウェスト・クリニックにも定期的に出演し、ICAやバンドーレンなどの主催コンクールでの審査員も務める。2023年にはインクルーシブ教育に関する研究でICA研究コンペティション第1位を獲得。十数作品の新作委嘱や芸術プロジェクトの企画にも携わる。",
    "現在、インディアナ大学クラリネット科准教授、バンドーレンおよびビュッフェ・クランポンのアーティストを務めるほか、ICAの次期会長（2028年９月より）でもある。",
  ],
  dateLabel: "2026年12月23日（水）",
  timeLabel: "10:30〜12:00",
  openTime: "10:15 開場",
  venue: "株式会社ビュッフェ・クランポン・ジャパン 多目的ホール “Salle Pavillon d’Or”",
  venueAddress: "東京メトロ「東陽町」駅 5番出口より徒歩3分",
  organiser: "一般社団法人日本クラリネット協会",
  cooperation: "株式会社ビュッフェ・クランポン・ジャパン",
  lessonFee: {
    member: "2,000円",
    general: "10,000円",
  },
  auditFee: {
    member: "無料",
    general: "1,000円",
  },
  lessonCapacity: "2名（1コマ45分・書類選考あり・学生会員優先）",
  lessonCapacityNote: "1コマ45分・通訳付き",
  schedule: [
    { time: "10:15", label: "開場・聴講受付" },
    { time: "10:30〜11:15", label: "受講①" },
    { time: "11:15〜12:00", label: "受講②" },
  ],
  lessonStatus: "closed" as const,
  lessonDeadline: "2026年11月30日（月）",
  lessonResultNote: "受講者には12月4日（金）までにご連絡します。",
  auditStatus: "open" as const,
  auditDeadline: "2026年12月22日（火）",
  /** 12/22（火）23:59 まで受け付ける */
  auditCloseAt: "2026-12-23T00:00:00+09:00",
  mailTag: "MC32",
  /** 申込フォームができたら URL を入れる。空のあいだはメール・FAXの案内を出す */
  applyFormUrl: "",
  applyEmail: "jca@jp-clarinet.org",
  applyFax: "03-6382-7872",
  lessonApplyItems: [
    "氏名",
    "氏名（ローマ字）",
    "会員番号",
    "携帯電話",
    "住所",
    "所属（学校名など）",
    "メールアドレス",
    "レッスン希望曲名",
    "伴奏者氏名（受講決定後にお知らせください）",
  ],
  auditApplyItems: ["氏名", "会員番号", "メールアドレス"],
  /** 受講者決定後の表示 */
  lessonClosedNote: "受講者（2名）は決定しました。たくさんのお申し込みをありがとうございました。",
  auditPaymentNote: "一般の方の聴講料（1,000円）は、当日、会場の受付でお支払いください。",
  auditApiPath: "/api/events/masterclass/masterclass-32/audit",
  contactHref: "/contact",
  status: "聴講受付中" as const,
  summary:
    "講師：セシリア・カン（国際クラリネット協会 次期会長／インディアナ大学 准教授）。受講者は決定しました。聴講を受け付けています（会員無料・一般1,000円、12月22日（火）締切）。",
  period: "2026年12月23日（水）10:30〜12:00",
  listVenue: "ビュッフェ・クランポン・ジャパン 多目的ホール “Salle Pavillon d’Or”",
} as const;
