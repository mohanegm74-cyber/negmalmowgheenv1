import type { School, Supervisor } from "./types";

/** Legacy school categories never determine supervisor ownership. */
export function generalSchools(schools: School[]): School[] {
  return schools.map((school) => ({ ...school, type: "public" }));
}

export function selectedSchools(supervisor: Pick<Supervisor, "deptId" | "privateSchoolIds">, schools: School[]): School[] {
  const byId = new Map(schools.map((school) => [school.id, school]));
  return [...new Set(supervisor.privateSchoolIds)].flatMap((id) => {
    const school = byId.get(id);
    return school?.deptId === supervisor.deptId ? [school] : [];
  });
}