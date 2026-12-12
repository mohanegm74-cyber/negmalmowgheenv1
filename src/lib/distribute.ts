import type { Department, Distribution, Grid, School, Settings, Supervisor } from "./types";
import { selectedSchools } from "./schools";

export const MEETING = "اجتماع القسم";
export const OFF = "—";

function iso(d: Date) { return d.toISOString().slice(0, 10); }

/** Working dates for a department within the plan window (Friday always off). */
export function planDates(settings: Settings, dept: Department): string[] {
  const out: string[] = [];
  if (!settings.startDate || !settings.endDate) return out;
  const holidays = new Set([...settings.holidays, ...dept.holidays]);
  const d = new Date(settings.startDate + "T00:00:00Z");
  const end = new Date(settings.endDate + "T00:00:00Z");
  while (d <= end) {
    const wd = d.getUTCDay();
    const key = iso(d);
    const meetingDay = dept.meetingFreq !== "none" && wd === dept.meetingDay;
    if (wd !== 5 && (meetingDay || !(wd === 6 && !dept.saturdayWork)) && !holidays.has(key)) out.push(key);
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** The department's most recent plan for a month other than the one being planned. */
export function previousMonthGrid(distributions: Distribution[], deptId: string, month: string): Grid | undefined {
  return distributions
    .filter((item) => item.deptId === deptId && item.month !== month)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.grid;
}

function rotate<T>(items: T[], by: number): T[] {
  const n = items.length;
  return n ? items.map((_, k) => items[(k + by) % n] as T) : [];
}

/**
 * Each supervisor's selected schools first, then the remaining department schools.
 * Within each group, schools that were not visited in the previous month's plan come first.
 */
export function autoDistribute(settings: Settings, dept: Department, sups: Supervisor[], schools: School[], variant = 0, previous?: Grid): Grid {
  const dates = planDates(settings, dept);
  const departmentSchools = schools.filter((s) => s.deptId === dept.id);
  const visited = new Set(Object.values(previous ?? {}).flatMap((row) => Object.values(row)));
  const missedFirst = (list: School[], by: number) => [
    ...rotate(list.filter((school) => !visited.has(school.name)), by),
    ...rotate(list.filter((school) => visited.has(school.name)), by),
  ].map((school) => school.name).filter(Boolean);
  const grid: Grid = {};
  let meetingCount = 0;
  const queues = sups.map((s, i) => {
    const chosen = selectedSchools(s, departmentSchools);
    const priv = missedFirst(chosen, variant);
    const chosenIds = new Set(chosen.map((school) => school.id));
    const rot = missedFirst(departmentSchools.filter((school) => !chosenIds.has(school.id)), i + variant);
    return { priv, rot, p: 0, r: 0 };
  });
  for (const date of dates) {
    const wd = new Date(date + "T00:00:00Z").getUTCDay();
    let isMeeting = false;
    if (dept.meetingFreq !== "none" && wd === dept.meetingDay) {
      isMeeting = dept.meetingFreq === "weekly" || meetingCount % 2 === 0;
      meetingCount++;
    }
    const row: Record<string, string> = {};
    sups.forEach((s, i) => {
      const q = queues[i];
      if (!q) return;
      if (isMeeting) row[s.id] = MEETING;
      else if (!s.workDays.includes(wd)) row[s.id] = OFF;
      else if (q.p < q.priv.length) row[s.id] = q.priv[q.p++] ?? OFF;
      else if (q.rot.length) row[s.id] = q.rot[q.r++ % q.rot.length] ?? OFF;
      else if (q.priv.length) row[s.id] = q.priv[q.p++ % q.priv.length] ?? OFF;
      else row[s.id] = OFF;
    });
    grid[date] = row;
  }
  return grid;
}
