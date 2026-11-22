import { useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowRight, Bell, LogOut, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { logout } from "@/lib/store";
import { cn } from "@/lib/utils";

export interface Tab { key: string; label: string; icon: LucideIcon }

export function Shell({ title, subtitle, tabs, active, onTab, unread, onBell, children }: {
  title: string; subtitle: string; tabs: Tab[]; active: string; onTab: (k: string) => void;
  unread?: number; onBell?: () => void; children: ReactNode;
}) {
  const navigate = useNavigate();
  const router = useRouter();
  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <header className="no-print bg-navy-gradient text-primary-foreground">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <Logo size={52} />
          <div className="flex-1">
            <h1 className="text-lg font-extrabold text-gold">{title}</h1>
            <p className="text-xs opacity-80">{subtitle}</p>
          </div>
          {onBell && (
            <button onClick={onBell} className="relative rounded-full p-2 hover:bg-primary-foreground/10" aria-label="الإشعارات">
              <Bell className={cn("h-5 w-5", unread ? "blink-soft text-gold" : "")} />
              {!!unread && <span className="absolute -top-1 -left-1 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold">{unread}</span>}
            </button>
          )}
          <button onClick={() => router.history.back()} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm hover:bg-primary-foreground/10"><ArrowRight className="h-4 w-4" />عودة</button>
          <button onClick={() => { void logout().then(() => navigate({ to: "/", replace: true })); }} className="flex items-center gap-1 rounded-lg bg-gold px-3 py-2 text-sm font-bold text-navy-deep hover:opacity-90"><LogOut className="h-4 w-4" />خروج</button>
        </div>
        <nav className="bg-nav">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2">
            {tabs.map((t) => {
              const on = t.key === active;
              return (
                <button key={t.key} onClick={() => onTab(t.key)}
                  className={cn("flex shrink-0 items-center gap-2 border-b-4 px-4 py-3 text-sm font-bold transition-colors",
                    on ? "shimmer border-gold bg-nav-active text-gold" : "border-transparent hover:bg-nav-active/60")}>
                  <t.icon className={cn("h-4 w-4", on && "logo-glow")} />{t.label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl p-4 animate-in fade-in duration-500">{children}</main>
    </div>
  );
}

export function Panel({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-4 rounded-xl border bg-card p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-navy">{title}</h2>
        <div className="no-print flex flex-wrap gap-2">{actions}</div>
      </div>
      {children}
    </section>
  );
}

export function Btn({ variant = "primary", className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "gold" | "ghost" | "danger" }) {
  const v = { primary: "bg-primary text-primary-foreground", gold: "bg-gold text-navy-deep", ghost: "border bg-card text-foreground", danger: "bg-destructive text-destructive-foreground" }[variant];
  return <button {...p} className={cn("rounded-lg px-3 py-2 text-sm font-bold transition hover:opacity-90 disabled:opacity-50", v, className)} />;
}

export const inputCls = "w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

export function Table({ head, rows, green }: { head: ReactNode[]; rows: ReactNode[][]; green?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-sm">
        <thead><tr className={green ? "bg-nav text-primary-foreground" : "bg-navy text-primary-foreground"}>{head.map((h, i) => <th key={i} className="border border-border/30 px-3 py-2 text-right font-bold">{h}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={head.length} className="p-6 text-center text-muted-foreground">لا توجد بيانات</td></tr>}
          {rows.map((r, i) => <tr key={i} className="odd:bg-card even:bg-zebra">{r.map((c, j) => <td key={j} className="border px-3 py-2">{c}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}
