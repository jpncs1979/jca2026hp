import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getFromHeader } from "@/lib/email";
import { clientIpFrom, guardPublicForm, SPAM_MESSAGES_JA } from "@/lib/form-spam";
import { MASTERCLASS_32 } from "@/lib/masterclass-32";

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
    const memberType = body.memberType === "member" ? "member" : body.memberType === "general" ? "general" : "";
    const memberNumber = String(body.memberNumber ?? "").trim();
    const people = Number(body.people);
    const note = String(body.note ?? "").trim();

    if (!name || !email) {
      return NextResponse.json({ error: "氏名とメールアドレスは必須です。" }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "メールアドレスの形式を確認してください。" }, { status: 400 });
    }
    if (!memberType) {
      return NextResponse.json({ error: "会員・一般のどちらかを選んでください。" }, { status: 400 });
    }
    if (!Number.isInteger(people) || people < 1 || people > 5) {
      return NextResponse.json({ error: "人数は1〜5名で選んでください。" }, { status: 400 });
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
    const typeLabel = memberType === "member" ? "日本クラリネット協会会員" : "一般";
    const fee =
      memberType === "member"
        ? "無料"
        : `${people * 1000}円（1,000円×${people}名・当日受付でお支払い）`;

    const detailRows =
      row("氏名", name) +
      row("ふりがな", kana) +
      row("区分", typeLabel) +
      (memberType === "member" ? row("会員番号", memberNumber) : "") +
      row("人数", `${people}名`) +
      row("聴講料", fee) +
      row("メールアドレス", email) +
      row("ご連絡など", note);

    const officeHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>
<p>ウェブサイトから「${escapeHtml(mc.title)}」の聴講申込がありました。</p>
<table style="border-collapse:collapse;">${detailRows}</table>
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
<p style="margin-top:16px;">当日は開場時刻以降に会場の受付へお越しください。${memberType === "general" ? escapeHtml(mc.auditPaymentNote) : ""}</p>
<p>講師の帰国便の都合により、12:00 で終了します。ご不明な点は、このメールへの返信でお問い合わせください。</p>
<hr />
<p style="color:#666;font-size:12px;">一般社団法人 日本クラリネット協会 事務局<br>${escapeHtml(mc.applyEmail)}</p>
</body></html>`;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: emailUser, pass: emailAppPassword.replace(/\s/g, "") },
    });

    await transporter.sendMail({
      from: getFromHeader(),
      to: officeNotifyEmail,
      replyTo: email,
      subject: `【MC32聴講申込】${name.slice(0, 40)}（${typeLabel}・${people}名）`,
      html: officeHtml,
    });

    try {
      await transporter.sendMail({
        from: getFromHeader(),
        to: email,
        replyTo: officeNotifyEmail,
        subject: `【日本クラリネット協会】${mc.title} 聴講お申し込みの受付`,
        html: applicantHtml,
      });
    } catch (e) {
      // 事務局には届いているので、申込自体は成功として扱う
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
