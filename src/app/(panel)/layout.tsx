import { cookies } from "next/headers";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/login/Logo";
import { SidebarNav } from "@/components/panel/SidebarNav";
import { PageBackground } from "@/components/ui/PageBackground";
import { ROLE_COOKIE } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const role = normalizeRole(cookieStore.get(ROLE_COOKIE)?.value) ?? "admin";

  return (
    <div className="relative flex min-h-screen flex-1">
      <PageBackground overlay="panel" />

      <div className="relative flex min-h-screen w-full flex-col md:flex-row">
        <aside className="flex w-full flex-col border-b border-border bg-surface/60 backdrop-blur-sm md:w-60 md:border-b-0 md:border-r">
          <div className="border-b border-border px-5 py-5">
            <Logo compact />
          </div>

          <SidebarNav role={role} />

          <div className="border-t border-border p-3">
            <form action={logout}>
              <button
                type="submit"
                className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-white/60 transition-colors hover:bg-surface hover:text-white"
              >
                Çıkış Yap
              </button>
            </form>
          </div>
        </aside>

        <main className="flex-1 overflow-auto p-4 sm:p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
