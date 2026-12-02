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
import { MASTERCLASS_MAX_PEOPLE, masterclassFee } from "@/lib/masterclass-applications";

const schema = z
  .object({
    name: z.string().min(1, "氏名を入力してください").max(100),
    kana: z.string().max(100).optional(),
    email: z
      .string()
      .min(1, "メールアドレスを入力してください")
      .email("有効なメールアドレスを入力してください"),
    memberNumber: z.string().max(30).optional(),
    memberCount: z.string(),
    generalCount: z.string(),
    note: z.string().max(2000, "2,000文字以内で入力してください").optional(),
  })
  .superRefine((v, ctx) => {
    const total = Number(v.memberCount) + Number(v.generalCount);
    if (total < 1 || total > MASTERCLASS_MAX_PEOPLE) {
      ctx.addIssue({
        code: "custom",
        path: ["generalCount"],
        message: `人数は会員・一般あわせて1〜${MASTERCLASS_MAX_PEOPLE}名で選んでください`,
      });
    }
  });

type FormValues = z.infer<typeof schema>;

type Props = {
  /** 送信先（各回の auditApiPath） */
  apiPath: string;
  /** ページ内で項目のidを分けるための名前（各回の slug） */
  formId: string;
};

export function AuditForm({ apiPath, formId }: Props) {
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
      memberNumber: "",
      memberCount: "0",
      generalCount: "0",
      note: "",
    },
  });
  const memberCount = Number(useWatch({ control: form.control, name: "memberCount" }));
  const generalCount = Number(useWatch({ control: form.control, name: "generalCount" }));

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
      const res = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          memberCount: Number(values.memberCount),
          generalCount: Number(values.generalCount),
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
        <div className="space-y-2">
          <p className="text-sm font-medium">人数 *</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
            {(
              [
                { name: "memberCount", label: "日本クラリネット協会会員（無料）" },
                { name: "generalCount", label: "一般（1名1,000円）" },
              ] as const
            ).map((opt) => (
              <FormField
                key={opt.name}
                control={form.control}
                name={opt.name}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{opt.label}</FormLabel>
                    <FormControl>
                      <select
                        {...field}
                        className="h-9 w-32 rounded-md border border-input bg-background px-3 text-sm"
                      >
                        {Array.from({ length: MASTERCLASS_MAX_PEOPLE + 1 }, (_, n) => (
                          <option key={n} value={String(n)}>
                            {n}名
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            お申し込みの方ご自身も人数に入れてください。ご一緒の方は、会員か一般かで分けてお選びください。
          </p>
          {memberCount + generalCount > 0 ? (
            <p className="text-sm">
              合計 {memberCount + generalCount}名　聴講料{" "}
              {masterclassFee(generalCount).toLocaleString("ja-JP")}円
            </p>
          ) : null}
        </div>
        {memberCount > 0 ? (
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
          <label htmlFor={`${formId}_company_website`}>Company website</label>
          <input
            id={`${formId}_company_website`}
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
