import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Users, Trophy, LayoutDashboard, LogOut, Megaphone, BookOpen, Music2, MessageCircle, GraduationCap } from "lucide-react";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    const requested = (await headers()).get("x-jca-path") ?? "/admin";
    const nextPath =
      requested === "/admin" || requested.startsWith("/admin/") || requested.startsWith("/admin?")
        ? requested
        : "/admin";
    redirect(`/mypage?redirect=${encodeURIComponent(nextPath)}`);
  }

  // profiles が存在するか確認し、is_admin をチェック
  let isAdmin = false;
  try {
    const { createAdminClient } = await import("@/lib/supabase/server");
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("is_admin")
      .eq("user_id", user.id)
      .single();
    isAdmin = profile?.is_admin === true;
  } catch {
    // テーブル未作成 or キー未設定
  }

  if (!isAdmin) {
    redirect("/mypage?admin_denied=1");
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-40 border-b border-border bg-white">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <Link href="/admin" className="font-semibold text-navy">
            事務局管理
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/admin"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-navy"
            >
              <LayoutDashboard className="size-4" />
              ダッシュボード
            </Link>
            <Link
              href="/admin/members"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-navy"
            >
              <Users className="size-4" />
              会員管理
            </Link>
            <Link
              href="/admin/competitions"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-navy"
            >
              <Trophy className="size-4" />
              コンクール
            </Link>
            <Link
              href="/admin/masterclass"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-navy"
            >
              <GraduationCap className="size-4" />
              マスタークラス
            </Link>
            <Link
              href="/admin/news"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-navy"
            >
              <Megaphone className="size-4" />
              お知らせ
            </Link>
            <Link
              href="/admin/member-contents"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-navy"
            >
              <BookOpen className="size-4" />
              会員コンテンツ
            </Link>
            <Link
              href="/admin/consultation"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-navy"
            >
              <MessageCircle className="size-4" />
              相談室
            </Link>
            <Link
              href="/admin/patronage-concerts"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-navy"
            >
              <Music2 className="size-4" />
              後援演奏会
            </Link>
            <Link href="/" className="text-sm text-muted-foreground hover:text-navy">
              サイトへ
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-navy"
              >
                <LogOut className="size-4" />
                ログアウト
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
