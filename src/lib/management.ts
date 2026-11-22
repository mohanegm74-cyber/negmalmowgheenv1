import type { DB, Supervisor } from "./types";

export function emptySupervisor(deptId: string): Omit<Supervisor, "id"> {
  return { deptId, name: "", job: "", decision: "", code: "", phone: "", nationalId: "", qualification: "", qualDate: "", workDays: [0, 1, 2, 3, 4], privateSchoolIds: [] };
}

export function parseSupervisors(text: string, deptId: string, makeId: () => string): Supervisor[] {
  if (!deptId) return [];
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).flatMap((line) => {
    const [name = "", job = "", decision = "", code = "", phone = "", nationalId = "", qualification = "", qualDate = ""] = line.split(/\t|,|،/).map((value) => value.trim());
    return name ? [{ ...emptySupervisor(deptId), id: makeId(), name, job, decision, code, phone, nationalId, qualification, qualDate }] : [];
  });
}

/** Search never changes the deletion scope; archive existing schools in one store update. */
export function removeSchools(db: DB, deptId: string | undefined, makeId: () => string, at: string): DB {
  const removed = db.schools.filter((school) => !deptId || school.deptId === deptId);
  const ids = new Set(removed.map((school) => school.id));
  return {
    ...db,
    schools: db.schools.filter((school) => !ids.has(school.id)),
    supervisors: db.supervisors.map((supervisor) => ({ ...supervisor, privateSchoolIds: supervisor.privateSchoolIds.filter((id) => !ids.has(id)) })),
    archive: [...removed.map((school) => ({ id: makeId(), kind: "school" as const, label: school.name, data: school, at })), ...db.archive],
  };
}