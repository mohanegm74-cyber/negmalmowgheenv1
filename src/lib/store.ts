import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { cloudPassword, departmentEmail, departmentIdFromEmail } from "./cloud-auth";
import { adminSignIn, ensureAdminAccount, syncDepartmentAccount } from "./cloud.functions";
import type { ArchiveItem, DB, Department, Grid, MeetingFreq, Settings, Supervisor } from "./types";
import { generalSchools, selectedSchools } from "./schools";

const LEGACY_KEY = "negm-v1-db";
const LOCAL_BACKUP_KEY = "negm-v2-local-backup";
const IMPORT_KEY = "negm-cloud-imported";

export const uid = () => Math.random().toString(36).slice(2, 10);
export const pin = () => String(Math.floor(1000 + Math.random() * 9000));

const initial: DB = {
  settings: {
    adminName: "إدارة أبوحماد التعليمية", startDate: "", endDate: "", month: "", holidays: [],
    designer: "محمد نجم", followupManager: "مدير المتابعة", generalManager: "المدير العام",
    copyright: "وكيل أول وزارة التربية والتعليم بالشرقية الأستاذ محمد رمضان غريب",
  },
  departments: [], schools: [], supervisors: [], distributions: [], notices: [], archive: [], backups: [], autoBackup: false,
};

let cache: DB = initial;
let activeSession: Session | null = null;
let activeUserId: string | null = null;
let realtimeChannel: RealtimeChannel | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let persistChain: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

class AccountChangedError extends Error {}
let authWatcherStarted = false;
let accountChangeHandled = false;

/** Tabs share one browser sign-in, so a tab opened as another account must stop instead of saving under it. */
function handleAccountChanged() {
  if (accountChangeHandled) return;
  accountChangeHandled = true;
  activeSession = null;
  activeUserId = null;
  if (refreshTimer) clearTimeout(refreshTimer);
  toast.error("تم الدخول بحساب آخر في هذا المتصفح، لذلك لم يُحفظ التعديل. سجّل الدخول من جديد.", { duration: 8000 });
  setTimeout(() => window.location.assign("/"), 3000);
}

async function assertSameAccount() {
  const { data } = await supabase.auth.getSession();
  if (!activeUserId || data.session?.user.id !== activeUserId) throw new AccountChangedError("تم الدخول بحساب آخر في هذا المتصفح");
}

function watchAccountChanges() {
  if (authWatcherStarted) return;
  authWatcherStarted = true;
  supabase.auth.onAuthStateChange((_event, session) => {
    if (activeUserId && session && session.user.id !== activeUserId) handleAccountChanged();
  });
}

export type Session = { role: "admin" } | { role: "dept"; deptId: string };

type DataTable = keyof Database["public"]["Tables"];

function notify() {
  listeners.forEach((listener) => listener());
}

function emptyDepartment(id = "", name = ""): Department {
  return {
    id, name, password: "", firstSupervisor: "", academicYear: "", saturdayWork: false,
    meetingDay: 4, meetingFreq: "none", holidays: [],
  };
}

function normalizeDB(db: DB): DB {
  const departments = Array.isArray(db.departments) ? db.departments : [];
  const deptIds = new Set(departments.map((department) => department.id));
  const schools = generalSchools((Array.isArray(db.schools) ? db.schools : []).filter((school) => deptIds.has(school.deptId)));
  const supervisors = (Array.isArray(db.supervisors) ? db.supervisors : [])
    .filter((supervisor) => deptIds.has(supervisor.deptId))
    .map((supervisor) => {
      const privateSchoolIds = selectedSchools({ ...supervisor, privateSchoolIds: supervisor.privateSchoolIds ?? [] }, schools).map((school) => school.id);
      return privateSchoolIds.length === supervisor.privateSchoolIds?.length
        ? supervisor
        : { ...supervisor, privateSchoolIds };
    });
  return {
    ...initial,
    ...db,
    settings: { ...initial.settings, ...(db.settings ?? {}) },
    departments,
    schools,
    supervisors,
    distributions: (Array.isArray(db.distributions) ? db.distributions : []).filter((item) => deptIds.has(item.deptId)),
    notices: (Array.isArray(db.notices) ? db.notices : []).filter((item) => deptIds.has(item.deptId)),
    archive: Array.isArray(db.archive) ? db.archive : [],
    backups: Array.isArray(db.backups) ? db.backups : [],
    autoBackup: Boolean(db.autoBackup),
  };
}

export function getDB(): DB {
  return cache;
}

export function useDB(): DB {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    getDB,
    () => initial,
  );
}

function readLegacyDB(): DB | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    return raw ? normalizeDB({ ...initial, ...JSON.parse(raw) } as DB) : null;
  } catch {
    return null;
  }
}

export async function loadPublicData() {
  const [departmentsResult, settingsResult] = await Promise.all([
    supabase.from("public_directory").select("id, name").order("name"),
    supabase.from("public_login_settings").select("admin_name, designer, followup_manager, general_manager, copyright").maybeSingle(),
  ]);
  if (departmentsResult.error) throw departmentsResult.error;
  if (settingsResult.error) throw settingsResult.error;
  const settings = settingsResult.data;
  cache = {
    ...initial,
    settings: {
      ...initial.settings,
      ...(settings ? {
        adminName: settings.admin_name ?? initial.settings.adminName,
        designer: settings.designer ?? initial.settings.designer,
        followupManager: settings.followup_manager ?? initial.settings.followupManager,
        generalManager: settings.general_manager ?? initial.settings.generalManager,
        copyright: settings.copyright ?? initial.settings.copyright,
      } : {}),
    },
    departments: (departmentsResult.data ?? []).map((department) => emptyDepartment(department.id ?? "", department.name ?? "")),
  };
  notify();
}

export async function resolveSession(): Promise<Session | null> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;
  const { data: roles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userData.user.id);
  if (rolesError) throw rolesError;
  if (roles?.some((row) => row.role === "admin")) return { role: "admin" };
  if (roles?.some((row) => row.role === "dept")) {
    const deptId = departmentIdFromEmail(userData.user.email);
    if (deptId) return { role: "dept", deptId };
  }
  return null;
}

function meetingFreq(value: string): MeetingFreq {
  return value === "weekly" || value === "biweekly" ? value : "none";
}

async function loadCloudDB() {
  const [settingsResult, departmentsResult, schoolsResult, supervisorsResult, linksResult,
    distributionsResult, noticesResult, archiveResult, backupsResult] = await Promise.all([
    supabase.from("settings").select("*").maybeSingle(),
    supabase.from("departments").select("*").order("name"),
    supabase.from("schools").select("*").order("name"),
    supabase.from("supervisors").select("*").order("name"),
    supabase.from("supervisor_schools").select("*"),
    supabase.from("distributions").select("*").order("created_at", { ascending: false }),
    supabase.from("notices").select("*").order("at", { ascending: false }),
    supabase.from("archive").select("*").order("at", { ascending: false }),
    supabase.from("backups").select("*").order("at", { ascending: false }),
  ]);
  const results = [settingsResult, departmentsResult, schoolsResult, supervisorsResult, linksResult,
    distributionsResult, noticesResult, archiveResult, backupsResult];
  const failed = results.find((result) => result.error);
  if (failed?.error) throw failed.error;

  const linksBySupervisor = new Map<string, string[]>();
  for (const link of linksResult.data ?? []) {
    linksBySupervisor.set(link.supervisor_id, [...(linksBySupervisor.get(link.supervisor_id) ?? []), link.school_id]);
  }
  const settingsRow = settingsResult.data;
  const settings: Settings = settingsRow ? {
    adminName: settingsRow.admin_name,
    startDate: settingsRow.start_date,
    endDate: settingsRow.end_date,
    month: settingsRow.month,
    holidays: settingsRow.holidays,
    designer: settingsRow.designer,
    followupManager: settingsRow.followup_manager,
    generalManager: settingsRow.general_manager,
    copyright: settingsRow.copyright,
  } : initial.settings;

  cache = normalizeDB({
    settings,
    departments: (departmentsResult.data ?? []).map((row) => ({
      id: row.id, name: row.name, password: row.password, firstSupervisor: row.first_supervisor,
      academicYear: row.academic_year, saturdayWork: row.saturday_work, meetingDay: row.meeting_day,
      meetingFreq: meetingFreq(row.meeting_freq), holidays: row.holidays,
    })),
    schools: (schoolsResult.data ?? []).map((row) => ({
      id: row.id, name: row.name, type: "public",
      address: row.address, phone: row.phone, deptId: row.dept_id,
    })),
    supervisors: (supervisorsResult.data ?? []).map((row) => ({
      id: row.id, deptId: row.dept_id, name: row.name, job: row.job, decision: row.decision,
      code: row.code, phone: row.phone, nationalId: row.national_id, qualification: row.qualification,
      qualDate: row.qual_date, workDays: row.work_days, privateSchoolIds: linksBySupervisor.get(row.id) ?? [],
    })),
    distributions: (distributionsResult.data ?? []).map((row) => ({
      id: row.id, deptId: row.dept_id, month: row.month, createdAt: row.created_at,
      sent: row.sent, grid: row.grid as unknown as Grid,
    })),
    notices: (noticesResult.data ?? []).map((row) => ({
      id: row.id, deptId: row.dept_id, text: row.text, at: row.at, read: row.read,
    })),
    archive: (archiveResult.data ?? []).map((row) => ({
      id: row.id, kind: row.kind as ArchiveItem["kind"], label: row.label,
      data: row.data, at: row.at,
    })),
    backups: (backupsResult.data ?? []).map((row) => ({ id: row.id, at: row.at, data: row.data, auto: row.auto })),
    autoBackup: settingsRow?.auto_backup ?? false,
  });
  notify();
}

function scheduleCloudRefresh() {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    void persistChain.then(loadCloudDB).catch((error) => console.error("Cloud refresh failed", error));
  }, 500);
}

function startRealtime() {
  if (realtimeChannel) void supabase.removeChannel(realtimeChannel);
  const tables = ["settings", "departments", "schools", "supervisors", "supervisor_schools", "distributions", "notices", "archive", "backups"];
  let channel = supabase.channel(`negm-${activeUserId ?? "public"}-${Date.now()}`);
  for (const table of tables) {
    channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, scheduleCloudRefresh);
  }
  realtimeChannel = channel.subscribe();
}

async function importLegacyDataIfNeeded(session: Session) {
  if (session.role !== "admin" || localStorage.getItem(IMPORT_KEY)) return;
  const legacy = readLegacyDB();
  const hasLegacyData = legacy && (legacy.departments.length || legacy.schools.length || legacy.supervisors.length || legacy.distributions.length);
  if (!hasLegacyData) {
    localStorage.setItem(IMPORT_KEY, "empty");
    return;
  }
  if (cache.departments.length || cache.schools.length || cache.supervisors.length) {
    localStorage.setItem(IMPORT_KEY, "cloud-not-empty");
    return;
  }
  await setDB(() => legacy);
  localStorage.setItem(IMPORT_KEY, "complete");
  toast.success("تم نقل بيانات هذا المتصفح إلى Lovable Cloud");
}

export async function initialiseAuthenticatedStore(): Promise<Session> {
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData.user) throw new Error("سجل الدخول أولاً");
  const session = await resolveSession();
  if (!session) throw new Error("هذا الحساب لا يملك صلاحية للدخول");
  activeUserId = userData.user.id;
  activeSession = session;
  accountChangeHandled = false;
  watchAccountChanges();
  await loadCloudDB();
  startRealtime();
  await importLegacyDataIfNeeded(session);
  return session;
}

export function useCloudSession(requiredRole: Session["role"]) {
  const [state, setState] = useState<{ ready: boolean; session: Session | null; error: string }>({ ready: false, session: null, error: "" });
  useEffect(() => {
    let live = true;
    setState({ ready: false, session: null, error: "" });
    void initialiseAuthenticatedStore()
      .then((session) => {
        if (!live) return;
        if (session.role !== requiredRole) setState({ ready: true, session: null, error: "هذا الحساب لا يملك صلاحية لفتح هذه الصفحة" });
        else setState({ ready: true, session, error: "" });
      })
      .catch((error: unknown) => {
        if (live) setState({ ready: true, session: null, error: error instanceof Error ? error.message : "تعذر تحميل البيانات" });
      });
    return () => { live = false; };
  }, [requiredRole]);
  return state;
}

export async function loginAdmin(username: string, password: string) {
  activeUserId = null;
  await ensureAdminAccount();
  const tokens = await adminSignIn({ data: { username, password } }).catch(() => null);
  const { error } = tokens ? await supabase.auth.setSession(tokens) : { error: true };
  if (error) throw new Error("بيانات الدخول غير صحيحة");
  return initialiseAuthenticatedStore();
}

export async function loginDepartment(deptId: string, password: string) {
  if (!deptId || !/^\d{4}$/.test(password)) throw new Error("اختر القسم وأدخل الرقم السري المكوّن من 4 أرقام");
  activeUserId = null;
  const { error } = await supabase.auth.signInWithPassword({
    email: departmentEmail(deptId),
    password: cloudPassword("dept", password),
  });
  if (error) throw new Error("القسم أو الرقم السري غير صحيح");
  return initialiseAuthenticatedStore();
}

export async function logout() {
  if (refreshTimer) clearTimeout(refreshTimer);
  if (realtimeChannel) await supabase.removeChannel(realtimeChannel);
  realtimeChannel = null;
  activeSession = null;
  activeUserId = null;
  await supabase.auth.signOut();
  cache = initial;
  notify();
}

async function syncRows<T extends { id: string }, TTable extends DataTable>(
  table: TTable,
  previous: T[],
  next: T[],
  toRow: (value: T) => Database["public"]["Tables"][TTable]["Insert"],
) {
  const nextIds = new Set(next.map((row) => row.id));
  const removed = previous.filter((row) => !nextIds.has(row.id)).map((row) => row.id);
  if (removed.length) {
    const { error } = await supabase.from(table).delete().in("id", removed as never);
    if (error) throw error;
  }
  const previousById = new Map(previous.map((row) => [row.id, row]));
  const rows = next.filter((row) => {
    const old = previousById.get(row.id);
    return !old || JSON.stringify(toRow(old)) !== JSON.stringify(toRow(row));
  }).map(toRow);
  if (rows.length) {
    const { error } = await supabase.from(table).upsert(rows as never);
    if (error) throw error;
  }
}

function archiveDeptId(item: ArchiveItem) {
  if (item.kind === "department") return null;
  if (typeof item.data === "object" && item.data !== null && "deptId" in item.data) {
    const value = (item.data as { deptId?: unknown }).deptId;
    return typeof value === "string" ? value : null;
  }
  return null;
}

async function persistDiff(previous: DB, next: DB) {
  if (activeSession?.role === "admin") {
    const previousDepartments = new Map(previous.departments.map((department) => [department.id, department]));
    const accountsToSync = next.departments.filter((department) => {
      const old = previousDepartments.get(department.id);
      return !old || old.password !== department.password;
    });
    for (const department of accountsToSync) {
      await syncDepartmentAccount({ data: { id: department.id, password: department.password } });
    }
  }

  if (JSON.stringify(previous.settings) !== JSON.stringify(next.settings) || previous.autoBackup !== next.autoBackup) {
    const { error } = await supabase.from("settings").upsert({
      id: true,
      admin_name: next.settings.adminName,
      start_date: next.settings.startDate,
      end_date: next.settings.endDate,
      month: next.settings.month,
      holidays: next.settings.holidays,
      designer: next.settings.designer,
      followup_manager: next.settings.followupManager,
      general_manager: next.settings.generalManager,
      copyright: next.settings.copyright,
      auto_backup: next.autoBackup,
    });
    if (error) throw error;
  }

  await syncRows("departments", previous.departments, next.departments, (row) => ({
    id: row.id, name: row.name, password: row.password, first_supervisor: row.firstSupervisor,
    academic_year: row.academicYear, saturday_work: row.saturdayWork, meeting_day: row.meetingDay,
    meeting_freq: row.meetingFreq, holidays: row.holidays,
  }));
  await syncRows("schools", previous.schools, next.schools, (row) => ({
    id: row.id, name: row.name, type: row.type, address: row.address, phone: row.phone, dept_id: row.deptId,
  }));
  await syncRows("supervisors", previous.supervisors, next.supervisors, (row) => ({
    id: row.id, dept_id: row.deptId, name: row.name, job: row.job, decision: row.decision,
    code: row.code, phone: row.phone, national_id: row.nationalId, qualification: row.qualification,
    qual_date: row.qualDate, work_days: row.workDays,
  }));

  const previousSupervisors = new Map(previous.supervisors.map((supervisor) => [supervisor.id, supervisor]));
  const changedSupervisors = next.supervisors.filter((supervisor) =>
    JSON.stringify(previousSupervisors.get(supervisor.id)?.privateSchoolIds ?? []) !== JSON.stringify(supervisor.privateSchoolIds));
  if (changedSupervisors.length) {
    const ids = changedSupervisors.map((supervisor) => supervisor.id);
    const { error: deleteError } = await supabase.from("supervisor_schools").delete().in("supervisor_id", ids);
    if (deleteError) throw deleteError;
    const links = changedSupervisors.flatMap((supervisor) => supervisor.privateSchoolIds.map((schoolId) => ({
      supervisor_id: supervisor.id,
      school_id: schoolId,
    })));
    if (links.length) {
      const { error } = await supabase.from("supervisor_schools").insert(links);
      if (error) throw error;
    }
  }

  await syncRows("distributions", previous.distributions, next.distributions, (row) => ({
    id: row.id, dept_id: row.deptId, month: row.month, created_at: row.createdAt,
    sent: row.sent, grid: row.grid as unknown as Json,
  }));
  await syncRows("notices", previous.notices, next.notices, (row) => ({
    id: row.id, dept_id: row.deptId, text: row.text, at: row.at, read: row.read,
  }));
  await syncRows("archive", previous.archive, next.archive, (row) => ({
    id: row.id, kind: row.kind, label: row.label, data: row.data as Json,
    at: row.at, dept_id: archiveDeptId(row),
  }));
  await syncRows("backups", previous.backups, next.backups, (row) => ({
    id: row.id, at: row.at, data: row.data, auto: row.auto,
  }));
}

export function setDB(fn: (db: DB) => DB): Promise<void> {
  const previous = cache;
  cache = normalizeDB(fn(cache));
  const next = cache;
  try { localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(cache)); } catch { /* Cloud remains authoritative. */ }
  notify();
  if (!activeSession) return Promise.reject(new Error("سجل الدخول قبل حفظ البيانات"));
  const operation = persistChain.then(async () => {
    await assertSameAccount();
    await persistDiff(previous, next);
  });
  persistChain = operation.catch((error: unknown) => {
    if (error instanceof AccountChangedError) return handleAccountChanged();
    console.error("Cloud save failed", error);
    toast.error("تعذر حفظ التعديل في Lovable Cloud. تحقق من الاتصال ثم أعد المحاولة.");
  });
  return operation;
}

export function whenSaved() {
  return persistChain;
}

/** Explicit actions read through the store after pending writes, not a stale component snapshot. */
export async function refreshDB(): Promise<DB> {
  if (!activeSession) throw new Error("سجل الدخول قبل تحديث البيانات");
  await persistChain;
  await assertSameAccount().catch((error: unknown) => { handleAccountChanged(); throw error; });
  await loadCloudDB();
  return cache;
}
