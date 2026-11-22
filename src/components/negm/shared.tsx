import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Printer } from "lucide-react";
import { Btn, Panel, Table, inputCls } from "./Shell";
import { setDB, uid, useDB, whenSaved } from "@/lib/store";
import { DAYS, type School, type Supervisor } from "@/lib/types";

export function archive(kind: "department" | "school" | "supervisor" | "distribution", label: string, data: unknown) {
  setDB((db) => ({ ...db, archive: [{ id: uid(), kind, label, data, at: new Date().toISOString() }, ...db.archive] }));
}

/* ---------- Schools ---------- */
export function SchoolsManager({ deptId, allowDeptPick }: { deptId?: string; allowDeptPick?: boolean }) {
  const db = useDB();
  const [f, setF] = useState<Omit<School, "id">>({ name: "", type: "public", address: "", phone: "", deptId: deptId ?? "" });
  const [bulk, setBulk] = useState(""); const [q, setQ] = useState(""); const [type, setType] = useState("all");
  const [edit, setEdit] = useState<string | null>(null);
  const list = db.schools.filter((s) => (!deptId || s.deptId === deptId) && (type === "all" || s.type === type) && s.name.includes(q));
  const dName = (id: string) => db.departments.find((d) => d.id === id)?.name ?? "—";
  const save = () => {
    if (!f.name.trim()) return void toast.error("اسم المدرسة مطلوب");
    if (!f.deptId) return void toast.error("اختر القسم");
    setDB((db) => ({ ...db, schools: edit ? db.schools.map((s) => s.id === edit ? { ...s, ...f } : s) : [...db.schools, { ...f, id: uid() }] }));
    toast.success(edit ? "تم التعديل" : "تم الحفظ"); setEdit(null); setF({ ...f, name: "", address: "", phone: "" });
  };
  const addBulk = () => {
    const did = f.deptId; if (!did) return void toast.error("اختر القسم");
    const rows = bulk.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
      const [name = "", t = "", address = "", phone = ""] = l.split(/\t|,|،/).map((x) => x.trim());
      return { id: uid(), name, type: (t.includes("خاص") ? "private" : "public") as School["type"], address, phone, deptId: did };
    });
    setDB((db) => ({ ...db, schools: [...db.schools, ...rows] })); setBulk(""); toast.success(`تمت إضافة ${rows.length} مدرسة`);
  };
  return (<>
    <Panel title={edit ? "تعديل مدرسة" : "إضافة مدرسة"} actions={<Btn onClick={save}>{edit ? "تعديل" : "حفظ"}</Btn>}>
      <div className="grid gap-2 md:grid-cols-5">
        <input className={inputCls} placeholder="اسم المدرسة" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select className={inputCls} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as School["type"] })}><option value="public">عامة</option><option value="private">خاصة</option></select>
        <input className={inputCls} placeholder="العنوان" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
        <input className={inputCls} placeholder="الهاتف" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        {allowDeptPick && <select className={inputCls} value={f.deptId} onChange={(e) => setF({ ...f, deptId: e.target.value })}><option value="">— القسم —</option>{db.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}
      </div>
    </Panel>
    <Panel title="إضافة جماعية (سطر لكل مدرسة: الاسم، النوع، العنوان، الهاتف)" actions={<Btn variant="gold" onClick={addBulk}>حفظ الكل</Btn>}>
      <textarea className={inputCls + " h-28"} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={"مدرسة النور، عامة\nمدرسة الأمل، خاصة"} />
    </Panel>
    <Panel title={`المدارس (${list.length})`} actions={<>
      <input className={inputCls + " w-48"} placeholder="بحث…" value={q} onChange={(e) => setQ(e.target.value)} />
      <select className={inputCls + " w-32"} value={type} onChange={(e) => setType(e.target.value)}><option value="all">الكل</option><option value="public">عامة</option><option value="private">خاصة</option></select></>}>
      <Table head={["المدرسة", "النوع", "العنوان", "الهاتف", "القسم", ""]} rows={list.map((s) => [s.name, s.type === "private" ? "خاصة" : "عامة", s.address, s.phone, dName(s.deptId),
        <div className="flex gap-1" key="a"><Btn variant="ghost" onClick={() => { setEdit(s.id); setF(s); }}>تعديل</Btn>
          <Btn variant="danger" onClick={() => { archive("school", s.name, s); setDB((db) => ({ ...db, schools: db.schools.filter((x) => x.id !== s.id) })); }}>حذف</Btn></div>])} />
    </Panel>
  </>);
}

/* ---------- Supervisors ---------- */
const emptySup = (deptId: string): Omit<Supervisor, "id"> => ({ deptId, name: "", job: "", decision: "", code: "", phone: "", nationalId: "", qualification: "", qualDate: "", workDays: [0, 1, 2, 3, 4], privateSchoolIds: [] });
const supFields: [keyof Omit<Supervisor, "id">, string][] = [["name", "الاسم"], ["job", "الوظيفة"], ["decision", "القرار/التكليف"], ["code", "الكود"], ["phone", "الهاتف"], ["nationalId", "الرقم القومي"], ["qualification", "المؤهل"], ["qualDate", "تاريخ المؤهل"]];

export function SupervisorsManager({ deptId }: { deptId: string }) {
  const db = useDB();
  const [f, setF] = useState(emptySup(deptId)); const [edit, setEdit] = useState<string | null>(null); const [bulk, setBulk] = useState("");
  const [pasteSchools, setPasteSchools] = useState(""); const [saving, setSaving] = useState(false);
  const privates = db.schools.filter((s) => s.deptId === deptId && s.type === "private");
  const list = db.supervisors.filter((s) => s.deptId === deptId);
  const privateNames = (supervisor: Supervisor) => supervisor.privateSchoolIds
    .map((id) => db.schools.find((school) => school.id === id)?.name)
    .filter(Boolean).join("، ");
  const save = async () => {
    if (!f.name.trim()) return void toast.error("اسم الموجه مطلوب");
    let ids = f.privateSchoolIds;
    if (pasteSchools.trim()) {
      const names = pasteSchools.split("\n").map((x) => x.trim()).filter(Boolean);
      const matched = privates.filter((school) => names.includes(school.name));
      const missing = names.filter((name) => !privates.some((school) => school.name === name));
      if (missing.length) return void toast.error(`أضف هذه المدارس كمدارس خاصة أولاً: ${missing.join("، ")}`);
      ids = [...new Set([...ids, ...matched.map((school) => school.id)])];
    }
    setSaving(true);
    try {
      await setDB((db) => ({ ...db, supervisors: edit ? db.supervisors.map((s) => s.id === edit ? { ...s, ...f, privateSchoolIds: ids } : s) : [...db.supervisors, { ...f, privateSchoolIds: ids, id: uid() }] }));
      toast.success(edit ? "تم حفظ الموجه ومدارسه الخاصة" : "تمت إضافة الموجه وربط مدارسه الخاصة");
      setEdit(null); setF(emptySup(deptId)); setPasteSchools("");
    } catch {
      // The store reports the cloud error and keeps the form intact.
    } finally {
      setSaving(false);
    }
  };
  const addBulk = () => {
    const rows = bulk.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
      const c = l.split(/\t|,|،/).map((x) => x.trim());
      const s = { ...emptySup(deptId), id: uid() } as Supervisor;
      supFields.forEach(([k], i) => { (s as unknown as Record<string, string>)[k] = c[i] ?? ""; });
      return s;
    });
    setDB((db) => ({ ...db, supervisors: [...db.supervisors, ...rows] })); setBulk(""); toast.success(`تمت إضافة ${rows.length} موجه`);
  };
  const toggleDay = (d: number) => setF({ ...f, workDays: f.workDays.includes(d) ? f.workDays.filter((x) => x !== d) : [...f.workDays, d] });
  const togglePriv = (id: string) => setF({ ...f, privateSchoolIds: f.privateSchoolIds.includes(id) ? f.privateSchoolIds.filter((x) => x !== id) : [...f.privateSchoolIds, id] });
  return (<>
    <Panel title={edit ? "تعديل بيانات موجه" : "إضافة موجه"} actions={<Btn disabled={saving} onClick={save}>{saving ? "جارٍ الحفظ…" : edit ? "حفظ التعديل" : "حفظ"}</Btn>}>
      <div className="grid gap-2 md:grid-cols-4">{supFields.map(([k, l]) => <input key={k} className={inputCls} placeholder={l} type={k === "qualDate" ? "date" : "text"} value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}</div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm"><b>أيام العمل:</b>{[6, 0, 1, 2, 3, 4].map((d) => <label key={d} className="flex items-center gap-1"><input type="checkbox" checked={f.workDays.includes(d)} onChange={() => toggleDay(d)} />{DAYS[d]}</label>)}</div>
      <div className="mt-3 rounded-lg border bg-accent/40 p-3 text-sm"><b>المدارس الخاصة بالموجه ({f.privateSchoolIds.length} مختارة):</b>
        <p className="mt-1 text-xs text-muted-foreground">تُوزع هذه المدارس على الموجه أولاً، ثم تُستخدم مدارس القسم العامة عند عدم وجود مدرسة خاصة متاحة.</p>
        <div className="mt-2 flex flex-wrap gap-2">{privates.length === 0 && <span className="text-muted-foreground">لا توجد مدارس خاصة مضافة — أضفها من تبويب إضافة المدارس أولاً</span>}
          {privates.map((p) => <label key={p.id} className="flex cursor-pointer items-center gap-1 rounded border bg-card px-2 py-1"><input type="checkbox" checked={f.privateSchoolIds.includes(p.id)} onChange={() => togglePriv(p.id)} />{p.name}</label>)}</div>
        <textarea className={inputCls + " mt-2 h-16"} placeholder="أو الصق أسماء المدارس الخاصة المضافة مسبقاً (سطر لكل مدرسة)" value={pasteSchools} onChange={(e) => setPasteSchools(e.target.value)} />
      </div>
    </Panel>
    <Panel title="إضافة جماعية (الاسم، الوظيفة، القرار، الكود، الهاتف، الرقم القومي، المؤهل، تاريخ المؤهل)" actions={<Btn variant="gold" onClick={addBulk}>حفظ الكل</Btn>}>
      <textarea className={inputCls + " h-24"} value={bulk} onChange={(e) => setBulk(e.target.value)} />
    </Panel>
    <Panel title={`الموجهون (${list.length})`} actions={<Btn variant="gold" onClick={() => { void whenSaved().then(() => toast.success("بيانات الموجهين محفوظة ومتاحة للإدارة الآن")); }}>إرسال إلى الإدارة</Btn>}>
      <Table head={["الاسم", "الوظيفة", "الكود", "الهاتف", "أيام العمل", "المدارس الخاصة", ""]} rows={list.map((s) => [s.name, s.job, s.code, s.phone, s.workDays.map((d) => DAYS[d]).join("، "), privateNames(s) || "—",
        <div className="flex gap-1" key="a"><Btn variant="ghost" onClick={() => { setEdit(s.id); setF({ ...emptySup(deptId), ...s, privateSchoolIds: [...s.privateSchoolIds] }); }}>تعديل</Btn>
          <Btn variant="danger" onClick={() => { archive("supervisor", s.name, s); setDB((db) => ({ ...db, supervisors: db.supervisors.filter((x) => x.id !== s.id) })); }}>حذف</Btn></div>])} />
    </Panel>
  </>);
}

/* ---------- Official print frame + export ---------- */
export function OfficialFrame({ dept, month, children, id }: { dept: string; month: string; children: ReactNode; id: string }) {
  const db = useDB();
  return (
    <div id={id} className="rounded-lg border bg-card p-6" dir="rtl">
      <div className="mb-4 grid grid-cols-3 items-center border-b-2 border-navy pb-3 text-sm font-bold">
        <div>مديرية التربية والتعليم بالشرقية<br />{db.settings.adminName}</div>
        <div className="text-center text-base text-navy">خطة سير الموجهين<br /><span className="text-royal">قسم: {dept}</span></div>
        <div className="text-left">الشهر: {month || "—"}</div>
      </div>
      {children}
      <div className="mt-10 grid grid-cols-3 text-center text-sm font-bold">
        <div>الموجه الأول<br /><br />..................</div><div>مدير المتابعة<br /><br />..................</div><div>يعتمد مدير عام الإدارة<br /><br />..................</div>
      </div>
    </div>
  );
}

function download(name: string, html: string, mime: string) {
  const blob = new Blob(["\ufeff" + html], { type: mime });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
}
export function printTarget(targetId: string) {
  const target = document.getElementById(targetId);
  if (!target) return void toast.error("لا يوجد تقرير جاهز للطباعة");
  const cleanup = () => {
    document.body.classList.remove("printing-active");
    target.classList.remove("printing-target");
  };
  document.body.classList.add("printing-active");
  target.classList.add("printing-target");
  window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
  window.setTimeout(cleanup, 1000);
}

export function ExportButtons({ targetId, name }: { targetId: string; name: string }) {
  const html = () => `<html dir="rtl"><head><meta charset="utf-8"><style>table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px}</style></head><body>${document.getElementById(targetId)?.innerHTML ?? ""}</body></html>`;
  return (<>
    <Btn variant="gold" onClick={() => printTarget(targetId)}><Printer className="ml-1 inline h-4 w-4" />طباعة التقرير</Btn>
    <Btn variant="ghost" onClick={() => download(name + ".xls", html(), "application/vnd.ms-excel")}>Excel</Btn>
    <Btn variant="ghost" onClick={() => download(name + ".doc", html(), "application/msword")}>Word</Btn>
  </>);
}

/* ---------- Distribution grid ---------- */
export function DistGrid({ grid, sups, onEdit }: { grid: Record<string, Record<string, string>>; sups: Supervisor[]; onEdit?: (date: string, sid: string, v: string) => void }) {
  const dates = Object.keys(grid).sort();
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead><tr><th className="border bg-navy px-2 py-2 text-primary-foreground">اليوم</th><th className="border bg-navy px-2 py-2 text-primary-foreground">التاريخ</th>
          {sups.map((s) => <th key={s.id} className="border bg-nav px-2 py-2 text-primary-foreground">{s.name}</th>)}</tr></thead>
        <tbody>{dates.map((d) => (
          <tr key={d} className="odd:bg-card even:bg-zebra">
            <td className="border px-2 py-1 font-bold">{DAYS[new Date(d + "T00:00:00Z").getUTCDay()]}</td><td className="border px-2 py-1">{d}</td>
            {sups.map((s) => <td key={s.id} className="border px-1 py-1">
              {onEdit ? <input className="w-full bg-transparent px-1 outline-none focus:bg-accent" value={grid[d]?.[s.id] ?? ""} onChange={(e) => onEdit(d, s.id, e.target.value)} /> : grid[d]?.[s.id] ?? ""}
            </td>)}
          </tr>))}
          {dates.length === 0 && <tr><td colSpan={sups.length + 2} className="p-6 text-center text-muted-foreground">لا يوجد توزيع</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Reports ---------- */
export function Reports({ fixedDeptId }: { fixedDeptId?: string }) {
  const db = useDB();
  const [deptId, setDeptId] = useState(fixedDeptId ?? db.departments[0]?.id ?? "");
  const [kind, setKind] = useState("route"); const [supId, setSupId] = useState("all");
  const dept = db.departments.find((d) => d.id === (fixedDeptId ?? deptId));
  const sups = db.supervisors.filter((s) => s.deptId === dept?.id && (supId === "all" || s.id === supId));
  const dist = db.distributions.filter((d) => d.deptId === dept?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const schools = db.schools.filter((s) => s.deptId === dept?.id);
  const visits = (name: string) => dist ? Object.values(dist.grid).reduce((n, r) => n + Object.values(r).filter((v) => v === name).length, 0) : 0;
  let body: ReactNode;
  if (kind === "supervisors") body = <Table head={["الاسم", "الوظيفة", "القرار", "الكود", "الهاتف", "المؤهل"]} rows={sups.map((s) => [s.name, s.job, s.decision, s.code, s.phone, s.qualification])} />;
  else if (kind === "schools") body = <Table head={["المدرسة", "النوع", "العنوان", "الهاتف"]} rows={schools.map((s) => [s.name, s.type === "private" ? "خاصة" : "عامة", s.address, s.phone])} />;
  else if (kind === "visits") body = <Table head={["المدرسة", "عدد الزيارات"]} rows={schools.map((s) => [s.name, visits(s.name)])} />;
  else body = dist ? <DistGrid grid={dist.grid} sups={sups} /> : <p className="p-6 text-center text-muted-foreground">لم يتم حفظ توزيع لهذا القسم بعد</p>;
  return (
    <Panel title="التقارير" actions={<ExportButtons targetId="report-print" name={`تقرير-${dept?.name ?? ""}`} />}>
      <div className="no-print mb-3 grid gap-2 md:grid-cols-3">
        {!fixedDeptId && <select className={inputCls} value={deptId} onChange={(e) => setDeptId(e.target.value)}>{db.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}
        <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="route">تقرير خط السير (التوزيع)</option><option value="supervisors">تقرير الموجهين</option><option value="schools">تقرير المدارس</option><option value="visits">تقرير الزيارات</option></select>
        <select className={inputCls} value={supId} onChange={(e) => setSupId(e.target.value)}><option value="all">كل الموجهين</option>{db.supervisors.filter((s) => s.deptId === dept?.id).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>
      <OfficialFrame id="report-print" dept={dept?.name ?? "—"} month={dist?.month || db.settings.month}>{body}</OfficialFrame>
    </Panel>
  );
}
