import { MEETING, OFF } from "./distribute";
import type { DB, Distribution } from "./types";

export interface PlanFilter { deptId?: string; schoolId?: string; supervisorId?: string; search?: string }
export interface PlanRow { date: string; deptId: string; department: string; supervisorId: string; supervisor: string; school: string; month: string }

export function latestDistributions(db: DB): Distribution[] {
  const latest = new Map<string, Distribution>();
  for (const distribution of db.distributions) {
    const previous = latest.get(distribution.deptId);
    if (!previous || distribution.createdAt > previous.createdAt) latest.set(distribution.deptId, distribution);
  }
  return [...latest.values()];
}

export function planRows(db: DB, filter: PlanFilter = {}): PlanRow[] {
  const school = filter.schoolId ? db.schools.find((item) => item.id === filter.schoolId) : undefined;
  if (filter.schoolId && !school) return [];
  const search = filter.search?.trim().toLocaleLowerCase() ?? "";
  const rows: PlanRow[] = [];
  for (const dist of latestDistributions(db)) {
    const department = db.departments.find((item) => item.id === dist.deptId);
    if (!department || (filter.deptId && department.id !== filter.deptId) || (school && department.id !== school.deptId)) continue;
    for (const [date, assignments] of Object.entries(dist.grid)) {
      for (const [supervisorId, assignment] of Object.entries(assignments)) {
        if (filter.supervisorId && supervisorId !== filter.supervisorId) continue;
        if (school && assignment !== school.name) continue;
        if (!assignment || assignment === OFF) continue;
        const supervisor = db.supervisors.find((item) => item.id === supervisorId && item.deptId === department.id);
        if (!supervisor) continue;
        const row = { date, deptId: department.id, department: department.name, supervisorId, supervisor: supervisor.name, school: assignment, month: dist.month };
        if (search && ![date, row.department, row.supervisor, assignment, dist.month].some((value) => value.toLocaleLowerCase().includes(search))) continue;
        rows.push(row);
      }
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.department.localeCompare(b.department, "ar") || a.supervisor.localeCompare(b.supervisor, "ar"));
}

export function visitRows(db: DB, filter: PlanFilter = {}): PlanRow[] {
  return planRows(db, filter).filter((row) => row.school !== MEETING);
}