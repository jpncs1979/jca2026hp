import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getFromHeader } from "@/lib/email";
import { clientIpFrom, guardPublicForm, SPAM_MESSAGES_JA } from "@/lib/form-spam";
import { MASTERCLASS_32 } from "@/lib/masterclass-32";
import {
  MASTERCLASS_MAX_PEOPLE,
  masterclassFee,
  masterclassPeopleLabel,
} from "@/lib/masterclass-applications";
import { createAdminClient } from "@/lib/supabase/server";

/** 12/22（火）23:59 JST まで受け付ける */
const AUDIT_CLOSE_AT = Date.parse("2026-12-23T00:00:00+09:00");
const MAX_NOTE = 2_000;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br>");
}

function row(label: string, value: string): string {
  return `<tr><td style="vertical-align:top;padding:6px 12px 6px 0;font-weight:600;white-space:nowrap;">${label}</td><td style="padding:6px 0;">${escapeHtml(value || "—")}</td></tr>`;
}

export async function POST(request: Request) {
  try {
    if (Date.now() >= AUDIT_CLOSE_AT) {
      return NextResponse.json(
        { error: "聴講の受付は終了しました。" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const kana = String(body.kana ?? "").trim();
    const email = String(body.email ?? "").trim();
    const memberNumber = String(body.memberNumber ?? "").trim();
    // 公開前の画面を開いたままの人は、区分（memberType）と人数（people）で送ってくる
    const legacy = body.memberCount === undefined && body.generalCount === undefined;
    const memberCount = legacy
      ? body.memberType === "member"
        ? Number(body.people)
        : 0
      : Number(body.memberCount);
    const generalCount = legacy
      ? body.memberType === "general"
        ? Number(body.people)
        : 0
      : Number(body.generalCount);
    const people = memberCount + generalCount;
    const note = String(body.note ?? "").trim();

    if (!name || !email) {
      return NextResponse.json({ error: "氏名とメールアドレスは必須です。" }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "メールアドレスの形式を確認してください。" }, { status: 400 });
    }
    if (
      !Number.isInteger(memberCount) ||
      !Number.isInteger(generalCount) ||
      memberCount < 0 ||
      generalCount < 0 ||
      people < 1 ||
      people > MASTERCLASS_MAX_PEOPLE
    ) {
      return NextResponse.json(
        { error: `人数は会員・一般あわせて1〜${MASTERCLASS_MAX_PEOPLE}名で選んでください。` },
        { status: 400 }
      );
    }
    if (name.length > 100 || kana.length > 100 || memberNumber.length > 30 || note.length > MAX_NOTE) {
      return NextResponse.json({ error: "入力が長すぎます。" }, { status: 400 });
    }

    const spam = await guardPublicForm({
      honeypot: body.company_website,
      startedAt: body.startedAt,
      message: `${name} ${note}`.trim(),
      turnstileToken: body.turnstileToken,
      remoteIp: clientIpFrom(request),
      messages: SPAM_MESSAGES_JA,
    });
    if (!spam.ok) {
      if (spam.silent) {
        console.info("[MC32聴講] spam dropped:", spam.reason);
        return NextResponse.json({ ok: true });
      }
      return NextResponse.json({ error: spam.error }, { status: 400 });
    }

    const emailUser = process.env.EMAIL_USER;
    const emailAppPassword = process.env.EMAIL_APP_PASSWORD;
    const officeNotifyEmail = process.env.OFFICE_NOTIFY_EMAIL || emailUser;
    if (!emailUser || !emailAppPassword || !officeNotifyEmail) {
      console.error("[MC32聴講] メール設定が不足しています");
      return NextResponse.json(
        { error: "送信設定のため、しばらくしてからお試しください。" },
        { status: 500 }
      );
    }

    const mc = MASTERCLASS_32;
    const peopleLabel = masterclassPeopleLabel(memberCount, generalCount);
    const feeYen = masterclassFee(generalCount);
    const fee =
      feeYen === 0
        ? "無料"
        : `${feeYen.toLocaleString("ja-JP")}円（一般1,000円×${generalCount}名・当日受付でお支払い）`;

    // 管理画面用に保存する。失敗しても事務局へのメールは送る
    let saved = false;
    try {
      const { error } = await createAdminClient()
        .from("masterclass_applications")
        .insert({
          event_slug: mc.slug,
          name,
          kana: kana || null,
          email,
          member_number: memberCount > 0 ? memberNumber || null : null,
          member_count: memberCount,
          general_count: generalCount,
          fee: feeYen,
          note: note || null,
        });
      if (error) console.error("[MC32聴講] 保存に失敗:", error);
      else saved = true;
    } catch (e) {
      console.error("[MC32聴講] 保存に失敗:", e);
    }

    const detailRows =
      row("氏名", name) +
      row("ふりがな", kana) +
      (memberCount > 0 ? row("会員番号", memberNumber) : "") +
      row("人数", `${people}名（${peopleLabel}）`) +
      row("聴講料", fee) +
      row("メールアドレス", email) +
      row("ご連絡など", note);

    const officeHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>
<p>ウェブサイトから「${escapeHtml(mc.title)}」の聴講申込がありました。</p>
<table style="border-collapse:collapse;">${detailRows}</table>
<p>${saved ? "管理サイトの「マスタークラス」に登録済みです。" : "※管理サイトへの登録に失敗しました。この申込は一覧に入っていません。"}</p>
<hr /><p style="color:#666;font-size:12px;">一般社団法人 日本クラリネット協会 ウェブサイト</p>
</body></html>`;

    const applicantHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>
<p>${escapeHtml(name)} 様</p>
<p>日本クラリネット協会です。「${escapeHtml(mc.title)}」の聴講のお申し込みを受け付けました。</p>
<table style="border-collapse:collapse;">
${row("日時", `${mc.dateLabel} ${mc.timeLabel}（${mc.openTime}）`)}
${row("会場", `${mc.venue}\n${mc.venueAddress}`)}
${row("講師", `${mc.instructor.nameJa}（${mc.instructor.title}）`)}
</table>
<p style="margin-top:16px;font-weight:600;">お申し込み内容</p>
<table style="border-collapse:collapse;">${detailRows}</table>
<p style="margin-top:16px;">当日は開場時刻以降に会場の受付へお越しください。${generalCount > 0 ? escapeHtml(mc.auditPaymentNote) : ""}</p>
<p>ご不明な点は、このメールへの返信でお問い合わせください。</p>
<hr />
<p style="color:#666;font-size:12px;">一般社団法人 日本クラリネット協会 事務局<br>${escapeHtml(mc.applyEmail)}</p>
</body></html>`;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: emailUser, pass: emailAppPassword.replace(/\s/g, "") },
    });

    try {
      await transporter.sendMail({
        from: getFromHeader(),
        to: officeNotifyEmail,
        replyTo: email,
        subject: `【MC32聴講申込】${name.slice(0, 40)}（${peopleLabel}）`,
        html: officeHtml,
      });
    } catch (e) {
      // 保存できていれば管理サイトで確認できるので受付済みとする（再送信による二重登録を防ぐ）
      if (!saved) throw e;
      console.error("[MC32聴講] 事務局への通知メール送信に失敗:", e);
    }

    try {
      await transporter.sendMail({
        from: getFromHeader(),
        to: email,
        replyTo: officeNotifyEmail,
        subject: `【日本クラリネット協会】${mc.title} 聴講お申し込みの受付`,
        html: applicantHtml,
      });
    } catch (e) {
      // 事務局側では受け付けているので、申込自体は成功として扱う
      console.error("[MC32聴講] 申込者への確認メール送信に失敗:", e);
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[MC32聴講] POST error:", e);
    return NextResponse.json(
      { error: "送信に失敗しました。しばらくしてからお試しください。" },
      { status: 500 }
    );
  }
}
