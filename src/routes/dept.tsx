import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bell, FileText, School, Settings, Users } from "lucide-react";
import { Btn, Panel, Shell, inputCls } from "@/components/negm/Shell";
import { Reports, SchoolsManager, SupervisorsManager } from "@/components/negm/shared";
import { getSession, setDB, useDB } from "@/lib/store";
import { DAYS, type Department } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dept")({
  head: () => ({ meta: [
    { title: "واجهة القسم — Negm V1" }, { name: "description", content: "إدارة مدارس وموجهي القسم واستلام التوزيعات والإشعارات." },
    { property: "og:title", content: "واجهة القسم — Negm V1" }, { property: "og:description", content: "واجهة الأقسام في نظام خطوط سير الموجهين." },
  ] }),
  component: Dept,
});

const tabs = [
  { key: "settings", label: "الإعدادات", icon: Settings }, { key: "schools", label: "إضافة المدارس", icon: School },
  { key: "sups", label: "إدارة الموجهين", icon: Users }, { key: "reports", label: "التقارير", icon: FileText }, { key: "notices", label: "الإشعارات", icon: Bell },
];

function Dept() {
  const navigate = useNavigate(); const db = useDB(); const [tab, setTab] = useState("settings"); const [deptId, setDeptId] = useState<string | null>(null);
  useEffect(() => { const s = getSession(); if (s?.role !== "dept") navigate({ to: "/" }); else setDeptId(s.deptId); }, [navigate]);
  const dept = db.departments.find((d) => d.id === deptId);
  const notices = db.notices.filter((n) => n.deptId === deptId); const unread = notices.filter((n) => !n.read).length;
  const [last, setLast] = useState(unread);
  useEffect(() => { if (unread > last) toast.info("وصل إشعار جديد لقسمكم"); setLast(unread); }, [unread]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!deptId || !dept) return null;
  return (
    <Shell title={`قسم ${dept.name}`} subtitle="نظام Negm V1 — واجهة الأقسام" tabs={tabs} active={tab} onTab={setTab} unread={unread} onBell={() => setTab("notices")}>
      {tab === "settings" && <DeptSettings dept={dept} />}{tab === "schools" && <SchoolsManager deptId={dept.id} />}
      {tab === "sups" && <SupervisorsManager deptId={dept.id} />}{tab === "reports" && <Reports fixedDeptId={dept.id} />}
      {tab === "notices" && <Panel title="الإشعارات" actions={<Btn variant="ghost" onClick={() => setDB((db) => ({ ...db, notices: db.notices.map((n) => n.deptId === dept.id ? { ...n, read: true } : n) }))}>تحديد الكل كمقروء</Btn>}>
        {notices.length === 0 && <p className="p-6 text-center text-muted-foreground">لا توجد إشعارات</p>}
        <ul className="space-y-2">{notices.map((n) => <li key={n.id}><button onClick={() => setDB((db) => ({ ...db, notices: db.notices.map((x) => x.id === n.id ? { ...x, read: true } : x) }))}
          className={cn("flex w-full items-center gap-3 rounded-lg border p-3 text-right", !n.read && "border-gold bg-accent")}>
          <Bell className={cn("h-5 w-5", !n.read && "blink-soft text-royal")} /><div className="flex-1"><div className="font-bold">{n.text}</div><div className="text-xs text-muted-foreground">{new Date(n.at).toLocaleString("ar-EG")}</div></div>
          <span className="text-xs">{n.read ? "مقروء" : "غير مقروء"}</span></button></li>)}</ul>
      </Panel>}
    </Shell>
  );
}

function DeptSettings({ dept }: { dept: Department }) {
  const [d, setD] = useState(dept); const [hol, setHol] = useState("");
  const save = (msg: string) => { setDB((db) => ({ ...db, departments: db.departments.map((x) => x.id === d.id ? d : x) })); toast.success(msg); };
  return (
    <Panel title="إعدادات القسم" actions={<><Btn onClick={() => save("تم الحفظ")}>حفظ</Btn><Btn variant="ghost" onClick={() => save("تم حفظ الكل")}>حفظ الكل</Btn><Btn variant="gold" onClick={() => save("تم الإرسال إلى الإدارة")}>إرسال إلى الإدارة</Btn></>}>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="text-sm font-bold">العام الدراسي<input className={inputCls} value={d.academicYear} onChange={(e) => setD({ ...d, academicYear: e.target.value })} placeholder="2026/2027" /></label>
        <label className="text-sm font-bold">اسم القسم<input className={inputCls} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></label>
        <label className="text-sm font-bold">الموجه الأول<input className={inputCls} value={d.firstSupervisor} onChange={(e) => setD({ ...d, firstSupervisor: e.target.value })} /></label>
        <label className="text-sm font-bold">السبت يوم عمل؟<select className={inputCls} value={d.saturdayWork ? "1" : "0"} onChange={(e) => setD({ ...d, saturdayWork: e.target.value === "1" })}><option value="0">لا (إجازة)</option><option value="1">نعم</option></select></label>
        <label className="text-sm font-bold">يوم الاجتماع<select className={inputCls} value={d.meetingDay} onChange={(e) => setD({ ...d, meetingDay: +e.target.value })}>{[6, 0, 1, 2, 3, 4].map((x) => <option key={x} value={x}>{DAYS[x]}</option>)}</select></label>
        <label className="text-sm font-bold">تكرار الاجتماع<select className={inputCls} value={d.meetingFreq} onChange={(e) => setD({ ...d, meetingFreq: e.target.value as Department["meetingFreq"] })}><option value="weekly">أسبوعي</option><option value="biweekly">كل أسبوعين</option><option value="none">لا يوجد</option></select></label>
      </div>
      <div className="mt-4 text-sm font-bold">العطلات الرسمية للقسم</div>
      <div className="mt-1 flex gap-2"><input type="date" className={inputCls + " w-48"} value={hol} onChange={(e) => setHol(e.target.value)} /><Btn variant="gold" onClick={() => hol && setD({ ...d, holidays: [...new Set([...d.holidays, hol])] })}>إضافة</Btn></div>
      <div className="mt-2 flex flex-wrap gap-2">{d.holidays.map((h) => <button key={h} onClick={() => setD({ ...d, holidays: d.holidays.filter((x) => x !== h) })} className="rounded-full bg-accent px-3 py-1 text-xs">{h} ✕</button>)}</div>
    </Panel>
  );
}
