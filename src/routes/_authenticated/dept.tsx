import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bell, FileText, School, Settings, Users } from "lucide-react";
import { Btn, Panel, Shell, inputCls } from "@/components/negm/Shell";
import { Reports, SchoolsManager, SupervisorsManager } from "@/components/negm/shared";
import { setDB, useCloudSession, useDB } from "@/lib/store";
import { DAYS, type Department } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dept")({
  head: () => ({ meta: [
    { title: "واجهة القسم — Negm V1" }, { name: "description", content: "إدارة مدارس وموجهي القسم واستلام التوزيعات والإشعارات." },
    { property: "og:title", content: "واجهة القسم — Negm V1" }, { property: "og:description", content: "واجهة الأقسام في نظام خطوط سير الموجهين." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Dept,
});

const tabs = [
  { key: "settings", label: "الإعدادات", icon: Settings }, { key: "schools", label: "إضافة المدارس", icon: School },
  { key: "sups", label: "إدارة الموجهين", icon: Users }, { key: "reports", label: "التقارير", icon: FileText }, { key: "notices", label: "الإشعارات", icon: Bell },
];

function Dept() {
  const navigate = useNavigate();
  const db = useDB();
  const [tab, setTab] = useState("settings");
  const { ready, session, error } = useCloudSession("dept");
  const deptId = session?.role === "dept" ? session.deptId : null;
  const dept = db.departments.find((department) => department.id === deptId);
  const notices = db.notices.filter((notice) => notice.deptId === deptId);
  const unread = notices.filter((notice) => !notice.read).length;
  const [last, setLast] = useState(unread);

  useEffect(() => {
    if (ready && !session) {
      if (error) toast.error(error);
      void navigate({ to: "/" });
    }
  }, [ready, session, error, navigate]);

  useEffect(() => {
    if (unread > last) toast.info("وصل إشعار جديد لقسمكم");
    setLast(unread);
  }, [unread]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready || !session || !dept) return <div className="grid min-h-screen place-items-center bg-background font-bold text-navy">جارٍ تحميل بيانات القسم…</div>;

  return (
    <Shell title={`قسم ${dept.name}`} subtitle="نظام Negm V1 — واجهة الأقسام" tabs={tabs} active={tab} onTab={setTab} unread={unread} onBell={() => setTab("notices")}>
      {tab === "settings" && <DeptSettings dept={dept} />}{tab === "schools" && <SchoolsManager deptId={dept.id} />}
      {tab === "sups" && <SupervisorsManager deptId={dept.id} />}{tab === "reports" && <Reports fixedDeptId={dept.id} />}
      {tab === "notices" && <Panel title="الإشعارات" actions={<Btn variant="ghost" onClick={() => setDB((current) => ({ ...current, notices: current.notices.map((notice) => notice.deptId === dept.id ? { ...notice, read: true } : notice) }))}>تحديد الكل كمقروء</Btn>}>
        {notices.length === 0 && <p className="p-6 text-center text-muted-foreground">لا توجد إشعارات</p>}
        <ul className="space-y-2">{notices.map((notice) => <li key={notice.id}><button onClick={() => setDB((current) => ({ ...current, notices: current.notices.map((item) => item.id === notice.id ? { ...item, read: true } : item) }))}
          className={cn("flex w-full items-center gap-3 rounded-lg border p-3 text-right", !notice.read && "border-gold bg-accent")}>
          <Bell className={cn("h-5 w-5", !notice.read && "blink-soft text-royal")} /><div className="flex-1"><div className="font-bold">{notice.text}</div><div className="text-xs text-muted-foreground">{new Date(notice.at).toLocaleString("ar-EG")}</div></div>
          <span className="text-xs">{notice.read ? "مقروء" : "غير مقروء"}</span></button></li>)}</ul>
      </Panel>}
    </Shell>
  );
}

function DeptSettings({ dept }: { dept: Department }) {
  const [d, setD] = useState(dept);
  useEffect(() => setD(dept), [dept]);
  const [hol, setHol] = useState("");
  const [saving, setSaving] = useState(false);
  const save = async (msg: string) => {
    setSaving(true);
    try {
      await setDB((current) => ({ ...current, departments: current.departments.map((item) => item.id === d.id ? d : item) }));
      toast.success(msg);
    } catch {
      // The store reports the cloud error.
    } finally {
      setSaving(false);
    }
  };
  return (
    <Panel title="إعدادات القسم" actions={<><Btn disabled={saving} onClick={() => save("تم الحفظ")}>حفظ</Btn><Btn disabled={saving} variant="ghost" onClick={() => save("تم حفظ الكل")}>حفظ الكل</Btn><Btn disabled={saving} variant="gold" onClick={() => save("تم الإرسال إلى الإدارة")}>إرسال إلى الإدارة</Btn></>}>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="text-sm font-bold">العام الدراسي<input className={inputCls} value={d.academicYear} onChange={(event) => setD({ ...d, academicYear: event.target.value })} placeholder="2026/2027" /></label>
        <label className="text-sm font-bold">اسم القسم<input className={inputCls} value={d.name} onChange={(event) => setD({ ...d, name: event.target.value })} /></label>
        <label className="text-sm font-bold">الموجه الأول<input className={inputCls} value={d.firstSupervisor} onChange={(event) => setD({ ...d, firstSupervisor: event.target.value })} /></label>
        <label className="text-sm font-bold">السبت يوم عمل؟<select className={inputCls} value={d.saturdayWork ? "1" : "0"} onChange={(event) => setD({ ...d, saturdayWork: event.target.value === "1" })}><option value="0">لا (إجازة)</option><option value="1">نعم</option></select></label>
        <label className="text-sm font-bold">يوم الاجتماع<select className={inputCls} value={d.meetingDay} onChange={(event) => setD({ ...d, meetingDay: +event.target.value })}>{[6, 0, 1, 2, 3, 4].map((day) => <option key={day} value={day}>{DAYS[day]}</option>)}</select></label>
        <label className="text-sm font-bold">تكرار الاجتماع<select className={inputCls} value={d.meetingFreq} onChange={(event) => setD({ ...d, meetingFreq: event.target.value as Department["meetingFreq"] })}><option value="weekly">أسبوعي</option><option value="biweekly">كل أسبوعين</option><option value="none">لا يوجد</option></select></label>
      </div>
      <div className="mt-4 text-sm font-bold">العطلات الرسمية للقسم</div>
      <div className="mt-1 flex gap-2"><input type="date" className={inputCls + " w-48"} value={hol} onChange={(event) => setHol(event.target.value)} /><Btn variant="gold" onClick={() => hol && setD({ ...d, holidays: [...new Set([...d.holidays, hol])] })}>إضافة</Btn></div>
      <div className="mt-2 flex flex-wrap gap-2">{d.holidays.map((holiday) => <button key={holiday} onClick={() => setD({ ...d, holidays: d.holidays.filter((item) => item !== holiday) })} className="rounded-full bg-accent px-3 py-1 text-xs">{holiday} ✕</button>)}</div>
    </Panel>
  );
}
