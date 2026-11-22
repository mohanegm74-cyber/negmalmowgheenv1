import { describe, expect, it } from "vitest";
import { fixtureDB } from "@/test/negm-fixture";
import { latestDistributions, planRows } from "./reports";

describe("plan reports", () => {
  it("shows the latest plans for every department without duplicating old distributions", () => {
    expect(latestDistributions(fixtureDB()).map((dist) => dist.id)).toEqual(["new1", "new2"]);
    expect(planRows(fixtureDB()).map((row) => row.deptId).sort()).toEqual(["d1", "d1", "d2"]);
  });
  it("limits a department plan to that department", () => {
    expect(planRows(fixtureDB(), { deptId: "d1" }).map((row) => row.school)).toEqual(["النور", "الأمل"]);
  });
  it("limits a school plan by school and department even when another school has the same name", () => {
    expect(planRows(fixtureDB(), { schoolId: "school1" })).toMatchObject([{ deptId: "d1", supervisorId: "sup1", school: "النور", date: "2026-11-01" }]);
    expect(planRows(fixtureDB(), { schoolId: "school1" })).toHaveLength(1);
  });
  it("shows only the selected supervisor plan", () => {
    expect(planRows(fixtureDB(), { supervisorId: "sup2" }).map((row) => row.supervisor)).toEqual(["محمود"]);
  });
  it("searches department, supervisor, school, and date within the selected plan", () => {
    expect(planRows(fixtureDB(), { search: "الرياضيات" })).toHaveLength(1);
    expect(planRows(fixtureDB(), { search: "أحمد" })).toHaveLength(2);
    expect(planRows(fixtureDB(), { search: "الأمل" })).toHaveLength(1);
    expect(planRows(fixtureDB(), { deptId: "d1", search: "2026-11-02" }).map((row) => row.school)).toEqual(["الأمل"]);
  });
  it("cannot show another department through a school or supervisor selection", () => {
    expect(planRows(fixtureDB(), { deptId: "d1", supervisorId: "sup2" })).toEqual([]);
    expect(planRows(fixtureDB(), { deptId: "d1", schoolId: "school3" })).toEqual([]);
  });
});