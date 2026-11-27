import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/negm/Logo";
import { inputCls } from "@/components/negm/Shell";
import { supabase } from "@/integrations/supabase/client";
import { cloudPassword } from "@/lib/cloud-auth";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "إعادة تعيين كلمة المرور — Negm V1" }, { name: "description", content: "تعيين كلمة مرور جديدة لحساب إدارة نظام Negm V1." },
    { property: "og:title", content: "إعادة تعيين كلمة المرور — Negm V1" }, { property: "og:description", content: "تعيين كلمة مرور جديدة لحساب الإدارة." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [p, setP] = useState(""); const [c, setC] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (p.length < 6) return void toast.error("كلمة المرور 6 أحرف على الأقل");
    if (p !== c) return void toast.error("تأكيد كلمة المرور غير مطابق");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: cloudPassword("admin", p) });
    setBusy(false);
    if (error) return void toast.error("انتهت صلاحية الرابط، اطلب رابطاً جديداً");
    await supabase.auth.signOut(); toast.success("تم تغيير كلمة المرور، سجّل الدخول الآن"); await navigate({ to: "/" });
  };
  return (
    <div dir="rtl" className="flex min-h-screen flex-col items-center justify-center bg-navy-gradient px-4 text-primary-foreground">
      <Logo size={120} />
      <form onSubmit={submit} className="mt-6 w-full max-w-sm rounded-2xl border border-gold/40 bg-card p-6 text-card-foreground shadow-2xl">
        <h1 className="mb-4 text-center text-xl font-extrabold text-navy">تعيين كلمة مرور جديدة</h1>
        <input type="password" className={inputCls + " mb-3"} placeholder="كلمة المرور الجديدة" value={p} onChange={(e) => setP(e.target.value)} />
        <input type="password" className={inputCls + " mb-4"} placeholder="تأكيد كلمة المرور" value={c} onChange={(e) => setC(e.target.value)} />
        <button disabled={busy} className="shimmer w-full rounded-lg bg-gold py-3 font-extrabold text-navy-deep disabled:opacity-60">{busy ? "جارٍ الحفظ…" : "حفظ"}</button>
      </form>
    </div>
  );
}
