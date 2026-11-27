import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/negm/Logo";
import { inputCls } from "@/components/negm/Shell";
import { loadPublicData, loginAdmin, loginDepartment, useDB } from "@/lib/store";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "تسجيل الدخول — نظام Negm V1" },
    { name: "description", content: "نظام إدارة خطوط سير الموجهين لإدارة أبوحماد التعليمية." },
    { property: "og:title", content: "نظام Negm V1 — خطوط سير الموجهين" },
    { property: "og:description", content: "توزيع آلي للموجهين على المدارس وتقارير رسمية وإشعارات فورية للأقسام." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Login,
});

function Login() {
  const db = useDB();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"admin" | "dept">("admin");
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [deptId, setDeptId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadPublicData().catch(() => toast.error("تعذر تحميل قائمة الأقسام. تحقق من الاتصال."));
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "admin") {
        await loginAdmin(user, pass);
        await navigate({ to: "/admin" });
      } else {
        await loginDepartment(deptId, pass);
        await navigate({ to: "/dept" });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر تسجيل الدخول");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="rtl" className="flex min-h-screen flex-col items-center justify-center bg-navy-gradient px-4 py-10 text-primary-foreground">
      <Logo size={170} />
      <h1 className="mt-6 text-center text-3xl font-extrabold text-gold">نظام Negm V1</h1>
      <p className="mt-1 text-center text-sm opacity-85">نظام إدارة خطوط سير الموجهين — إدارة أبوحماد التعليمية</p>
      <form onSubmit={submit} className="mt-8 w-full max-w-sm rounded-2xl border border-gold/40 bg-card p-6 text-card-foreground shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="mb-4 grid grid-cols-2 rounded-lg bg-muted p-1 text-sm font-bold">
          {(["admin", "dept"] as const).map((item) => (
            <button type="button" key={item} onClick={() => { setMode(item); setPass(""); }} className={cn("rounded-md py-2", mode === item && "shimmer bg-navy text-gold")}>
              {item === "admin" ? "الإدارة" : "الأقسام"}
            </button>
          ))}
        </div>
        {mode === "admin"
          ? <input className={inputCls + " mb-3"} placeholder="اسم المستخدم" autoComplete="username" value={user} onChange={(event) => setUser(event.target.value)} />
          : <select className={inputCls + " mb-3"} value={deptId} onChange={(event) => setDeptId(event.target.value)}><option value="">— اختر القسم —</option>{db.departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select>}
        <input className={inputCls + " mb-4"} type="password" autoComplete="current-password" inputMode={mode === "dept" ? "numeric" : undefined} maxLength={mode === "dept" ? 4 : undefined} placeholder={mode === "admin" ? "كلمة المرور" : "الرقم السري (4 أرقام)"} value={pass} onChange={(event) => setPass(event.target.value.replace(mode === "dept" ? /\D/g : /$^/, ""))} />
        <button disabled={busy} className="shimmer w-full rounded-lg bg-gold py-3 font-extrabold text-navy-deep hover:opacity-90 disabled:opacity-60">
          {busy ? "جارٍ تسجيل الدخول…" : "تسجيل الدخول"}
        </button>
        {mode === "admin" && <button type="button" onClick={async () => {
          const email = window.prompt("أدخل البريد الإلكتروني المسجل لحساب الإدارة");
          if (!email) return;
          await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
          toast.success("إذا كان البريد مسجلاً فستصلك رسالة لإعادة تعيين كلمة المرور");
        }} className="mt-3 w-full text-center text-xs font-bold text-royal underline">نسيت كلمة المرور؟</button>}
        <p className="mt-3 text-center text-xs text-muted-foreground">البيانات مشتركة ومحفوظة سحابياً بين الإدارة والأقسام</p>
      </form>
      <footer className="mt-10 space-y-1 text-center text-xs opacity-85">
        <div>تصميم: <b className="text-gold">{db.settings.designer}</b> · {db.settings.followupManager} · {db.settings.generalManager}</div>
        <div>حقوق النشر محفوظة لـ: {db.settings.copyright}</div>
      </footer>
    </div>
  );
}
