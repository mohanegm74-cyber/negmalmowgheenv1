import { useEffect, useState } from "react";
import { getAdminAccount, updateAdminAccount } from "@/lib/cloud.functions";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import { Btn, Panel, Table, inputCls } from "./Shell";
import { DistGrid, ExportButtons, OfficialFrame, SupervisorsManager, archive } from "./shared";
import { getDB, pin, refreshDB, setDB, uid, useDB } from "@/lib/store";
import { autoDistribute, previousMonthGrid } from "@/lib/distribute";
import { DAYS, type DB, type Department, type Grid, type Settings } from "@/lib/types";

export function SettingsTab() {
  const db = useDB();
  const [s, setS] = useState<Settings>(db.settings); const [hol, setHol] = useState("");
  const f = (k: keyof Settings, l: string, type = "text") => <label className="text-sm font-bold">{l}<input type={type} className={inputCls} value={s[k] as string} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></label>;
  return (
    <Panel title="الإعدادات العامة" actions={<Btn onClick={() => { setDB((db) => ({ ...db, settings: s })); toast.success("تم حفظ الإعدادات"); }}>حفظ</Btn>}>
      <div className="grid gap-3 md:grid-cols-3">
        {f("adminName", "اسم الإدارة")}{f("startDate", "تاريخ بداية الخطة", "date")}{f("endDate", "تاريخ نهاية الخطة", "date")}{f("month", "الشهر")}
        {f("designer", "اسم المصمم")}{f("followupManager", "مدير المتابعة")}{f("generalManager", "المدير العام")}{f("copyright", "حقوق النشر")}
      </div>
      <div className="mt-4 text-sm font-bold">الإجازات الرسمية</div>
      <div className="mt-1 flex gap-2"><input type="date" className={inputCls + " w-48"} value={hol} onChange={(e) => setHol(e.target.value)} /><Btn variant="gold" onClick={() => hol && setS({ ...s, holidays: [...new Set([...s.holidays, hol])] })}>إضافة</Btn></div>
      <div className="mt-2 flex flex-wrap gap-2">{s.holidays.map((h) => <button key={h} onClick={() => setS({ ...s, holidays: s.holidays.filter((x) => x !== h) })} className="rounded-full bg-accent px-3 py-1 text-xs">{h} ✕</button>)}</div>
    </Panel>
  );
}

export function AdminAccountPanel() {
  const [f, setF] = useState({ username: "", email: "", currentPassword: "", newPassword: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => { void getAdminAccount().then((a) => setF((x) => ({ ...x, ...a }))).catch(() => toast.error("تعذر تحميل بيانات الحساب")); }, []);
  const save = async () => {
    if (!f.currentPassword) return void toast.error("أدخل كلمة المرور الحالية للتأكيد");
    if (f.newPassword !== f.confirm) return void toast.error("تأكيد كلمة المرور غير مطابق");
    setBusy(true);
    try {
      await updateAdminAccount({ data: { username: f.username, email: f.email, currentPassword: f.currentPassword, newPassword: f.newPassword } });
      setF((x) => ({ ...x, currentPassword: "", newPassword: "", confirm: "" })); toast.success("تم حفظ بيانات الدخول");
    } catch (e) { toast.error(e instanceof Error ? e.message : "تعذر الحفظ"); } finally { setBusy(false); }
  };
  const field = (k: keyof typeof f, l: string, type = "text") => <label className="text-sm font-bold">{l}<input type={type} className={inputCls} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <Panel title="حساب الإدارة (اسم المستخدم وكلمة المرور)" actions={<Btn disabled={busy} onClick={save}>{busy ? "جارٍ الحفظ…" : "حفظ بيانات الدخول"}</Btn>}>
      <div className="grid gap-3 md:grid-cols-3">
        {field("username", "اسم المستخدم")}{field("email", "البريد الإلكتروني للاستعادة", "email")}{field("currentPassword", "كلمة المرور الحالية", "password")}
        {field("newPassword", "كلمة المرور الجديدة (اختياري)", "password")}{field("confirm", "تأكيد كلمة المرور الجديدة", "password")}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">أضف بريدك لتتمكن من استعادة كلمة المرور من صفحة الدخول عبر «نسيت كلمة المرور؟».</p>
    </Panel>
  );
}

export function DepartmentsTab() {
  const db = useDB();
  const [name, setName] = useState(""); const [bulk, setBulk] = useState(""); const [q, setQ] = useState(""); const [edit, setEdit] = useState<{ id: string; name: string; password: string } | null>(null);
  const base = { firstSupervisor: "", academicYear: "", saturdayWork: false, meetingDay: 4, meetingFreq: "weekly" as const, holidays: [] };
  const add = async () => {
    if (!name.trim()) return void toast.error("اسم القسم مطلوب");
    try {
      await setDB((db) => ({ ...db, departments: [...db.departments, { ...base, id: uid(), name: name.trim(), password: pin() }] }));
      setName(""); toast.success("تمت إضافة القسم وتجهيز حسابه للدخول من أي جهاز");
    } catch { /* The store reports the cloud error. */ }
  };
  const addBulk = async () => {
    const n = bulk.split("\n").map((x) => x.trim()).filter(Boolean);
    if (!n.length) return void toast.error("أدخل اسم قسم واحد على الأقل");
    try {
      await setDB((db) => ({ ...db, departments: [...db.departments, ...n.map((name) => ({ ...base, id: uid(), name, password: pin() }))] }));
      setBulk(""); toast.success(`تمت إضافة ${n.length} قسم وتجهيز حساباتها`);
    } catch { /* The store reports the cloud error. */ }
  };
  const list = db.departments.filter((d) => d.name.includes(q));
  return (<>
    <Panel title="إضافة قسم" actions={<Btn onClick={add}>حفظ</Btn>}><input className={inputCls} placeholder="اسم القسم (تُولد كلمة مرور من 4 أرقام تلقائياً)" value={name} onChange={(e) => setName(e.target.value)} /></Panel>
    <Panel title="إضافة جماعية (سطر لكل قسم)" actions={<Btn variant="gold" onClick={addBulk}>حفظ الكل</Btn>}><textarea className={inputCls + " h-24"} value={bulk} onChange={(e) => setBulk(e.target.value)} /></Panel>
    <Panel title={`الأقسام (${list.length})`} actions={<input className={inputCls + " w-48"} placeholder="بحث…" value={q} onChange={(e) => setQ(e.target.value)} />}>
      <Table head={["القسم", "كلمة المرور", "الموجهون", "المدارس", ""]} rows={list.map((d) => edit?.id === d.id ? [
        <input key="n" className={inputCls} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />,
        <input key="p" className={inputCls} maxLength={4} value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value.replace(/\D/g, "") })} />, "", "",
        <Btn key="s" onClick={() => { if (edit.password.length !== 4) return void toast.error("كلمة المرور 4 أرقام"); setDB((db) => ({ ...db, departments: db.departments.map((x) => x.id === d.id ? { ...x, name: edit.name, password: edit.password } : x) })); setEdit(null); toast.success("تم التعديل"); }}>حفظ</Btn>]
        : [d.name, <code key="c" className="font-bold text-royal">{d.password}</code>, db.supervisors.filter((s) => s.deptId === d.id).length, db.schools.filter((s) => s.deptId === d.id).length,
          <div key="a" className="flex gap-1"><Btn variant="ghost" onClick={() => setEdit({ id: d.id, name: d.name, password: d.password })}>تعديل</Btn>
            <Btn variant="danger" onClick={() => { archive("department", d.name, d); setDB((db) => ({ ...db, departments: db.departments.filter((x) => x.id !== d.id) })); }}>حذف</Btn></div>])} />
    </Panel>
  </>);
}

export function SupervisorsReportTab() {
  const db = useDB(); const [sel, setSel] = useState("all"); const [q, setQ] = useState("");
  const list = db.supervisors.filter((s) => (sel === "all" || s.id === sel) && s.name.includes(q));
  return (
    <Panel title="تقرير بيانات الموجهين" actions={<><select className={inputCls + " w-48"} value={sel} onChange={(e) => setSel(e.target.value)}><option value="all">الكل</option>{db.supervisors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <input className={inputCls + " w-40"} placeholder="بحث…" value={q} onChange={(e) => setQ(e.target.value)} /><ExportButtons targetId="sup-report" name="بيانات-الموجهين" /></>}>
      <div id="sup-report"><Table head={["الاسم", "الوظيفة", "القرار/التكليف", "الكود", "الهاتف", "الرقم القومي", "المؤهل", "تاريخ المؤهل"]} rows={list.map((s) => [s.name, s.job, s.decision, s.code, s.phone, s.nationalId, s.qualification, s.qualDate])} /></div>
    </Panel>
  );
}

export function SupervisorsTab() {
  const db = useDB();
  const [deptId, setDeptId] = useState(db.departments[0]?.id ?? "");
  return <>
    <Panel title="إدارة الموجهين">
      <label className="text-sm font-bold">القسم<select aria-label="قسم الموجهين" className={inputCls} value={deptId} onChange={(event) => setDeptId(event.target.value)}>
        <option value="">اختر القسم</option>{db.departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
      </select></label>
    </Panel>
    {db.departments.some((dept) => dept.id === deptId) && <SupervisorsManager key={deptId} deptId={deptId} admin />}
  </>;
}

export function DistributionTab() {
  const db = useDB();
  const [deptId, setDeptId] = useState(db.departments[0]?.id ?? ""); const [grid, setGrid] = useState<Grid>({});
  const [running, setRunning] = useState(false); const [variant, setVariant] = useState(0);
  const dept = db.departments.find((d) => d.id === deptId); const sups = db.supervisors.filter((s) => s.deptId === deptId);
  const run = async (fresh = false) => {
    if (running) return;
    setRunning(true);
    try {
      const latest = await refreshDB();
      const currentDept = latest.departments.find((item) => item.id === deptId);
      if (!currentDept) return void toast.error("اختر القسم");
      if (!latest.settings.startDate || !latest.settings.endDate) return void toast.error("حدد تاريخ بداية ونهاية الخطة من الإعدادات");
      const currentSups = latest.supervisors.filter((item) => item.deptId === deptId);
      if (!currentSups.length) return void toast.error("لا يوجد موجهون لهذا القسم");
      const next = fresh ? variant + 1 : 0; setVariant(next);
      setGrid(autoDistribute(latest.settings, currentDept, currentSups, latest.schools, next, previousMonthGrid(latest.distributions, deptId, latest.settings.month)));
      toast.success("تم التوزيع وفق أحدث التعديلات المحفوظة");
    } catch {
      toast.error("تعذر تحديث البيانات؛ لم تتم إعادة التوزيع. أعد المحاولة.");
    } finally {
      setRunning(false);
    }
  };
  const save = async (send: boolean) => {
    if (!dept || !Object.keys(grid).length) return void toast.error("لا يوجد توزيع للحفظ");
    try {
      await setDB((db) => ({ ...db,
        distributions: [{ id: uid(), deptId: dept.id, month: db.settings.month, createdAt: new Date().toISOString(), sent: send, grid }, ...db.distributions.filter((d) => d.deptId !== dept.id || d.month !== db.settings.month)],
        notices: [{ id: uid(), deptId: dept.id, text: send ? `تم إرسال توزيع جديد لقسمكم — ${db.settings.month}` : `تم حفظ توزيع جديد لقسمكم — ${db.settings.month}`, at: new Date().toISOString(), read: false }, ...db.notices] }));
      toast.success(send ? "تم الإرسال للقسم وإشعاره" : "تم حفظ التوزيع");
    } catch { /* The store reports the cloud error. */ }
  };
  const loadSaved = (id: string) => { setDeptId(id); setGrid(getDB().distributions.find((d) => d.deptId === id)?.grid ?? {}); };
  return (
    <Panel title="التوزيع الآلي" actions={<>
      <select disabled={running} className={inputCls + " w-48"} value={deptId} onChange={(e) => loadSaved(e.target.value)}>{db.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
      <Btn disabled={running} onClick={() => run()}>{running ? "جارٍ التوزيع…" : "بدء التوزيع الآلي"}</Btn><Btn disabled={running} variant="ghost" onClick={() => run(true)}>إعادة التوزيع</Btn>
      <Btn disabled={running} variant="gold" onClick={() => save(false)}>حفظ التوزيع</Btn><Btn disabled={running} variant="gold" className="shimmer" onClick={() => save(true)}>إرسال للأقسام</Btn>
      <ExportButtons targetId="dist-print" name={`توزيع-${dept?.name ?? ""}`} /></>}>
      {dept && <div className="no-print mb-3 flex flex-wrap items-end gap-2 rounded-lg border p-2 text-sm">
        <label className="font-bold">يوم اجتماع القسم<select aria-label="يوم الاجتماع" className={inputCls + " w-36"} value={dept.meetingDay} onChange={(e) => setDB((db) => ({ ...db, departments: db.departments.map((x) => x.id === dept.id ? { ...x, meetingDay: +e.target.value } : x) }))}>{[6, 0, 1, 2, 3, 4].map((d) => <option key={d} value={d}>{DAYS[d]}</option>)}</select></label>
        <label className="font-bold">التكرار<select aria-label="تكرار الاجتماع" className={inputCls + " w-36"} value={dept.meetingFreq} onChange={(e) => setDB((db) => ({ ...db, departments: db.departments.map((x) => x.id === dept.id ? { ...x, meetingFreq: e.target.value as Department["meetingFreq"] } : x) }))}><option value="weekly">أسبوعي</option><option value="biweekly">كل أسبوعين</option><option value="none">لا يوجد</option></select></label>
        <span className="text-xs text-muted-foreground">تُحدَّث تلقائياً بأي تعديل يرسله القسم، وتُطبق عند إعادة التوزيع.</span>
      </div>}
      <p className="no-print mb-2 text-xs text-muted-foreground">يبدأ التوزيع بالمدارس التي لم تُزر في خطة الشهر السابق المحفوظة. يمكنك النقر على أي خلية لتعديلها يدوياً.</p>
      <OfficialFrame id="dist-print" dept={dept?.name ?? "—"} month={db.settings.month}>
        <DistGrid grid={grid} sups={sups} onEdit={(d, s, v) => setGrid((g) => ({ ...g, [d]: { ...g[d], [s]: v } }))} />
      </OfficialFrame>
    </Panel>
  );
}

export function ArchiveTab() {
  const db = useDB(); const [q, setQ] = useState("");
  const key = { department: "departments", school: "schools", supervisor: "supervisors", distribution: "distributions" } as const;
  const restore = (id: string) => setDB((db) => { const a = db.archive.find((x) => x.id === id)!; const k = key[a.kind];
    return { ...db, [k]: [...(db[k] as unknown[]), a.data], archive: db.archive.filter((x) => x.id !== id) } as DB; });
  const names = { department: "قسم", school: "مدرسة", supervisor: "موجه", distribution: "توزيع" };
  return (
    <Panel title="الأرشيف" actions={<input className={inputCls + " w-48"} placeholder="بحث…" value={q} onChange={(e) => setQ(e.target.value)} />}>
      <Table head={["النوع", "الاسم", "تاريخ الأرشفة", ""]} rows={db.archive.filter((a) => a.label.includes(q)).map((a) => [names[a.kind], a.label, new Date(a.at).toLocaleString("ar-EG"),
        <div key="x" className="flex gap-1"><Btn onClick={() => { restore(a.id); toast.success("تمت الاستعادة"); }}>استعادة</Btn><Btn variant="danger" onClick={() => setDB((db) => ({ ...db, archive: db.archive.filter((x) => x.id !== a.id) }))}>حذف نهائي</Btn></div>])} />
    </Panel>
  );
}

export function StatsTab() {
  const db = useDB();
  const visits: Record<string, number> = {}; const supVisits: Record<string, number> = {};
  db.distributions.forEach((d) => Object.values(d.grid).forEach((r) => Object.entries(r).forEach(([sid, v]) => { if (v && v !== "—" && v !== "اجتماع القسم") { visits[v] = (visits[v] ?? 0) + 1; supVisits[sid] = (supVisits[sid] ?? 0) + 1; } })));
  const deptData = db.departments.map((d) => ({ name: d.name, موجهين: db.supervisors.filter((s) => s.deptId === d.id).length, مدارس: db.schools.filter((s) => s.deptId === d.id).length }));
  const supData = db.supervisors.map((s) => ({ name: s.name, زيارات: supVisits[s.id] ?? 0 }));
  const schoolData = db.departments.map((d) => ({ name: d.name, value: db.schools.filter((s) => s.deptId === d.id).length }));
  const cards = [["الأقسام", db.departments.length], ["الموجهون", db.supervisors.length], ["المدارس", db.schools.length], ["إجمالي الزيارات", Object.values(visits).reduce((a, b) => a + b, 0)], ["الشهر", db.settings.month || "—"], ["الإجازات", db.settings.holidays.length]];
  return (<>
    <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-6">{cards.map(([l, v]) => <div key={l} className="shimmer rounded-xl bg-navy-gradient p-4 text-center text-primary-foreground"><div className="text-2xl font-extrabold text-gold">{v}</div><div className="text-xs">{l}</div></div>)}</div>
    <div className="grid gap-4 md:grid-cols-2">
      <Panel title="الأقسام (موجهون/مدارس)"><div className="h-64"><ResponsiveContainer><BarChart data={deptData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="موجهين" fill="var(--royal)" /><Bar dataKey="مدارس" fill="var(--gold)" /></BarChart></ResponsiveContainer></div></Panel>
      <Panel title="مدارس الأقسام"><div className="h-64"><ResponsiveContainer><PieChart><Pie data={schoolData} dataKey="value" nameKey="name" outerRadius={90} label>{schoolData.map((_, i) => <Cell key={i} fill={i % 2 ? "var(--gold)" : "var(--nav)"} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div></Panel>
      <Panel title="زيارات الموجهين"><div className="h-64"><ResponsiveContainer><BarChart data={supData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="زيارات" fill="var(--nav)" /></BarChart></ResponsiveContainer></div></Panel>
      <Panel title="زيارات المدارس" actions={<ExportButtons targetId="school-stats" name="إحصائيات-المدارس" />}><div id="school-stats"><Table head={["المدرسة", "الزيارات"]} rows={db.schools.map((s) => [s.name, visits[s.name] ?? 0])} /></div></Panel>
    </div>
  </>);
}

export function BackupTab() {
  const db = useDB();
  const create = (auto = false) => setDB((db) => { const { backups, ...rest } = db; void backups; return { ...db, backups: [{ id: uid(), at: new Date().toISOString(), data: JSON.stringify(rest), auto }, ...db.backups] }; });
  return (
    <Panel title="النسخ الاحتياطي" actions={<><label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={db.autoBackup} onChange={(e) => setDB((db) => ({ ...db, autoBackup: e.target.checked }))} />نسخ تلقائي يومي</label>
      <Btn onClick={() => { create(); toast.success("تم إنشاء نسخة احتياطية"); }}>إنشاء نسخة الآن</Btn></>}>
      <Table head={["التاريخ", "النوع", "الحجم", ""]} rows={db.backups.map((b) => [new Date(b.at).toLocaleString("ar-EG"), b.auto ? "تلقائية" : "يدوية", `${Math.round(b.data.length / 1024)} KB`,
        <div key="a" className="flex gap-1"><Btn variant="gold" onClick={() => { setDB((db) => ({ ...db, ...JSON.parse(b.data) })); toast.success("تمت الاستعادة"); }}>استعادة</Btn>
          <Btn variant="ghost" onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([b.data])); a.download = `negm-backup-${b.at.slice(0, 10)}.json`; a.click(); }}>تنزيل</Btn>
          <Btn variant="danger" onClick={() => setDB((db) => ({ ...db, backups: db.backups.filter((x) => x.id !== b.id) }))}>حذف</Btn></div>])} />
    </Panel>
  );
}

export function maybeAutoBackup() {
  const db = getDB(); if (!db.autoBackup) return;
  const today = new Date().toISOString().slice(0, 10);
  if (db.backups.some((b) => b.auto && b.at.startsWith(today))) return;
  setDB((d) => { const { backups, ...rest } = d; void backups; return { ...d, backups: [{ id: uid(), at: new Date().toISOString(), data: JSON.stringify(rest), auto: true }, ...d.backups] }; });
}
