import { describe, expect, it } from "vitest";
import { fixtureDB } from "@/test/negm-fixture";
import { emptySupervisor, parseSupervisors, removeSchools } from "./management";

describe("supervisor entry", () => {
  it("creates individual supervisors with the selected department", () => {
    expect(emptySupervisor("d1")).toMatchObject({ deptId: "d1", workDays: [0, 1, 2, 3, 4], privateSchoolIds: [] });
  });
  it("imports one supervisor per nonempty line, including names without other fields", () => {
    let id = 0;
    const rows = parseSupervisors("أحمد\r\n\nمحمود، موجه، قرار 1، 22، 0100، 123، بكالوريوس، 2020-01-01\nسارة\tموجه أول", "d1", () => String(++id));
    expect(rows.map((row) => row.name)).toEqual(["أحمد", "محمود", "سارة"]);
    expect(rows.map((row) => row.deptId)).toEqual(["d1", "d1", "d1"]);
    expect(rows[1]).toMatchObject({ job: "موجه", decision: "قرار 1", code: "22", phone: "0100", nationalId: "123", qualification: "بكالوريوس", qualDate: "2020-01-01" });
    expect(rows[2]?.job).toBe("موجه أول");
  });
  it("does not add unnamed supervisors or assign them without a department", () => {
    expect(parseSupervisors("\n ، موجه\n", "d1", () => "id")).toEqual([]);
    expect(parseSupervisors("أحمد", "", () => "id")).toEqual([]);
  });
});

describe("delete all schools", () => {
  it("deletes and archives only the selected department schools and removes their supervisor links", () => {
    const original = fixtureDB();
    let id = 0;
    const next = removeSchools(original, "d1", () => String(++id), "2026-11-22T11:09:00Z");
    expect(next.schools.map((school) => school.id)).toEqual(["school3"]);
    expect(next.archive.map((item) => item.label)).toEqual(["النور", "الأمل"]);
    expect(next.supervisors.map((sup) => sup.privateSchoolIds)).toEqual([[], ["school3"]]);
    expect(next.distributions).toEqual(original.distributions);
    expect(original.schools).toHaveLength(3);
  });
  it("deletes every school when all departments are selected, retaining an archive entry per school", () => {
    let id = 0;
    const next = removeSchools(fixtureDB(), undefined, () => String(++id), "2026-11-22T11:09:00Z");
    expect(next.schools).toEqual([]);
    expect(next.archive).toHaveLength(3);
    expect(next.supervisors.map((sup) => sup.privateSchoolIds)).toEqual([[], []]);
  });
});