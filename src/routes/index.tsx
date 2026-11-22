import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/negm/Logo";
import { inputCls } from "@/components/negm/Shell";
import { setSession, useDB } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "تسجيل الدخول — نظام Negm V1" },
    { name: "description", content: "نظام إدارة خطوط سير الموجهين لإدارة أبوحماد التعليمية." },
    { property: "og:title", content: "نظام Negm V1 — خطوط سير الموجهين" },
    { property: "og:description", content: "توزيع آلي للموجهين على المدارس وتقارير رسمية وإشعارات فورية للأقسام." },
  ] }),
  component: Login,
});

function Login() {
  const db = useDB(); const navigate = useNavigate();
  const [mode, setMode] = useState<"admin" | "dept">("admin");
  const [user, setUser] = useState(""); const [pass, setPass] = useState(""); const [deptId, setDeptId] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "admin") {
      if (user === "admin" && pass === "1234") { setSession({ role: "admin" }); navigate({ to: "/admin" }); } else toast.error("بيانات الدخول غير صحيحة");
    } else {
      const d = db.departments.find((x) => x.id === deptId);
      if (d && d.password === pass) { setSession({ role: "dept", deptId: d.id }); navigate({ to: "/dept" }); } else toast.error("القسم أو الرقم السري غير صحيح");
    }
  };
  return (
    <div dir="rtl" className="flex min-h-screen flex-col items-center justify-center bg-navy-gradient px-4 py-10 text-primary-foreground">
      <Logo size={170} />
      <h1 className="mt-6 text-center text-3xl font-extrabold text-gold">نظام Negm V1</h1>
      <p className="mt-1 text-center text-sm opacity-85">نظام إدارة خطوط سير الموجهين — إدارة أبوحماد التعليمية</p>
      <form onSubmit={submit} className="mt-8 w-full max-w-sm rounded-2xl border border-gold/40 bg-card p-6 text-card-foreground shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="mb-4 grid grid-cols-2 rounded-lg bg-muted p-1 text-sm font-bold">
          {(["admin", "dept"] as const).map((m) => <button type="button" key={m} onClick={() => { setMode(m); setPass(""); }} className={cn("rounded-md py-2", mode === m && "shimmer bg-navy text-gold")}>{m === "admin" ? "الإدارة" : "الأقسام"}</button>)}
        </div>
        {mode === "admin"
          ? <input className={inputCls + " mb-3"} placeholder="اسم المستخدم" value={user} onChange={(e) => setUser(e.target.value)} />
          : <select className={inputCls + " mb-3"} value={deptId} onChange={(e) => setDeptId(e.target.value)}><option value="">— اختر القسم —</option>{db.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}
        <input className={inputCls + " mb-4"} type="password" inputMode={mode === "dept" ? "numeric" : undefined} maxLength={mode === "dept" ? 4 : undefined} placeholder={mode === "admin" ? "كلمة المرور" : "الرقم السري (4 أرقام)"} value={pass} onChange={(e) => setPass(e.target.value)} />
        <button className="shimmer w-full rounded-lg bg-gold py-3 font-extrabold text-navy-deep hover:opacity-90">تسجيل الدخول</button>
      </form>
      <footer className="mt-10 space-y-1 text-center text-xs opacity-85">
        <div>تصميم: <b className="text-gold">{db.settings.designer}</b> · {db.settings.followupManager} · {db.settings.generalManager}</div>
        <div>حقوق النشر محفوظة لـ: {db.settings.copyright}</div>
      </footer>
    </div>
  );
}
