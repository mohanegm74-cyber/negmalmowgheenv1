import type { Department, Grid, School, Settings, Supervisor } from "./types";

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
    if (wd !== 5 && !(wd === 6 && !dept.saturdayWork) && !holidays.has(key)) out.push(key);
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** Private schools of each supervisor first, then the department's public schools in rotation. */
export function autoDistribute(settings: Settings, dept: Department, sups: Supervisor[], schools: School[]): Grid {
  const dates = planDates(settings, dept);
  const byId = new Map(schools.map((s) => [s.id, s]));
  const publics = schools.filter((s) => s.deptId === dept.id && s.type === "public");
  const grid: Grid = {};
  let meetingCount = 0;
  const queues = sups.map((s, i) => {
    const priv = s.privateSchoolIds.map((id) => byId.get(id)?.name).filter(Boolean) as string[];
    const n = publics.length;
    const rot = n ? publics.map((_, k) => publics[(k + i) % n]!.name) : [];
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
      const q = queues[i]!;
      if (isMeeting) row[s.id] = MEETING;
      else if (!s.workDays.includes(wd)) row[s.id] = OFF;
      else if (q.p < q.priv.length) row[s.id] = q.priv[q.p++]!;
      else if (q.rot.length) row[s.id] = q.rot[q.r++ % q.rot.length]!;
      else if (q.priv.length) row[s.id] = q.priv[q.p++ % q.priv.length]!;
      else row[s.id] = OFF;
    });
    grid[date] = row;
  }
  return grid;
}
