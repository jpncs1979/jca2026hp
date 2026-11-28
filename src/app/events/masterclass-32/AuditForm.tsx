"use client";

import { useState, type BaseSyntheticEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { TurnstileField, turnstileSiteKey } from "@/components/TurnstileField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { MASTERCLASS_32 } from "@/lib/masterclass-32";

const schema = z.object({
  name: z.string().min(1, "氏名を入力してください").max(100),
  kana: z.string().max(100).optional(),
  email: z
    .string()
    .min(1, "メールアドレスを入力してください")
    .email("有効なメールアドレスを入力してください"),
  memberType: z.enum(["member", "general"], { message: "会員・一般のどちらかを選んでください" }),
  memberNumber: z.string().max(30).optional(),
  people: z.string().min(1),
  note: z.string().max(2000, "2,000文字以内で入力してください").optional(),
});

type FormValues = z.infer<typeof schema>;

export function AuditForm() {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [done, setDone] = useState<{ email: string } | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileEpoch, setTurnstileEpoch] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const turnstileEnabled = Boolean(turnstileSiteKey());

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      kana: "",
      email: "",
      memberType: undefined,
      memberNumber: "",
      people: "1",
      note: "",
    },
  });
  const memberType = useWatch({ control: form.control, name: "memberType" });

  const resetTurnstile = () => {
    setTurnstileToken("");
    setTurnstileEpoch((n) => n + 1);
  };

  const onSubmit = async (values: FormValues, event?: BaseSyntheticEvent) => {
    const formEl = event?.target as HTMLFormElement | undefined;
    const honeypot =
      (formEl?.elements.namedItem("company_website") as HTMLInputElement | null)?.value ?? "";
    setSubmitting(true);
    setErrorMessage(null);
    if (turnstileEnabled && !turnstileToken) {
      setErrorMessage("確認が終わっていません。少し待ってからもう一度送信してください。");
      setSubmitting(false);
      return;
    }
    try {
      const res = await fetch(MASTERCLASS_32.auditApiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          people: Number(values.people),
          company_website: honeypot,
          startedAt,
          turnstileToken,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        resetTurnstile();
        setErrorMessage(
          (data as { error?: string }).error ?? "送信に失敗しました。しばらくしてからお試しください。"
        );
        return;
      }
      setDone({ email: values.email });
      form.reset();
    } catch {
      setErrorMessage("送信に失敗しました。しばらくしてからお試しください。");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-lg border border-gold/40 bg-gold/5 p-4">
        <p className="font-medium text-gold">聴講のお申し込みを受け付けました</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {done.email} あてに受付のメールをお送りしました。届かない場合は、迷惑メールのフォルダもご確認ください。
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={() => {
            setStartedAt(Date.now());
            resetTurnstile();
            setDone(null);
          }}
        >
          別の方を申し込む
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="relative space-y-4 text-foreground">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>氏名 *</FormLabel>
              <FormControl>
                <Input {...field} autoComplete="name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="kana"
          render={({ field }) => (
            <FormItem>
              <FormLabel>ふりがな</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>メールアドレス *</FormLabel>
              <FormControl>
                <Input {...field} type="email" autoComplete="email" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="memberType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>区分 *</FormLabel>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
                {[
                  { value: "member", label: "日本クラリネット協会会員（無料）" },
                  { value: "general", label: "一般（1,000円）" },
                ].map((opt) => (
                  <label key={opt.value} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name={field.name}
                      value={opt.value}
                      checked={field.value === opt.value}
                      onChange={() => field.onChange(opt.value)}
                      className="size-4"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        {memberType === "member" ? (
          <FormField
            control={form.control}
            name="memberNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>会員番号（分かれば）</FormLabel>
                <FormControl>
                  <Input {...field} inputMode="numeric" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}
        <FormField
          control={form.control}
          name="people"
          render={({ field }) => (
            <FormItem>
              <FormLabel>人数 *</FormLabel>
              <FormControl>
                <select
                  {...field}
                  className="h-9 w-32 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={String(n)}>
                      {n}名
                    </option>
                  ))}
                </select>
              </FormControl>
              <p className="text-xs text-muted-foreground">
                ご家族・お友だちと一緒に来られる場合は、人数をお選びください（同じ区分の方のみ）。
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>ご連絡など</FormLabel>
              <FormControl>
                <Textarea {...field} rows={3} className="resize-y" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: "hidden",
            clip: "rect(0, 0, 0, 0)",
            whiteSpace: "nowrap",
            border: 0,
          }}
        >
          <label htmlFor="mc32_company_website">Company website</label>
          <input
            id="mc32_company_website"
            name="company_website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </div>
        <TurnstileField key={turnstileEpoch} onToken={setTurnstileToken} language="ja" />
        {errorMessage ? (
          <div
            className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
            role="alert"
          >
            {errorMessage}
          </div>
        ) : null}
        <Button
          type="submit"
          disabled={submitting}
          className="bg-gold text-gold-foreground hover:bg-gold-muted"
        >
          {submitting ? "送信中..." : "聴講を申し込む"}
        </Button>
      </form>
    </Form>
  );
}
