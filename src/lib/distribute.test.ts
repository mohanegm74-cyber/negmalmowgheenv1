import { describe, expect, it } from "vitest";
import { autoDistribute, MEETING, OFF, planDates, previousMonthGrid } from "./distribute";
import type { Department, Settings } from "./types";

const settings: Settings = { adminName: "", startDate: "2026-11-01", endDate: "2026-11-07", month: "", holidays: ["2026-11-03"], designer: "", followupManager: "", generalManager: "", copyright: "" };
const dept: Department = { id: "d", name: "x", password: "1234", firstSupervisor: "", academicYear: "", saturdayWork: false, meetingDay: 4, meetingFreq: "weekly", holidays: [] };

describe("distribution", () => {
  it("skips Friday, Saturday when off, and holidays", () => {
    // Nov 1 2026 is Sunday
    expect(planDates(settings, dept)).toEqual(["2026-11-01", "2026-11-02", "2026-11-04", "2026-11-05"]);
  });
  it("assigns private schools first, then public, and marks meeting/off days", () => {
    const g = autoDistribute(settings, dept,
      [{ id: "s", deptId: "d", name: "", job: "", decision: "", code: "", phone: "", nationalId: "", qualification: "", qualDate: "", workDays: [0, 1, 4], privateSchoolIds: ["p"] }],
      [{ id: "p", name: "خاصة", type: "public", address: "", phone: "", deptId: "d" }, { id: "u", name: "عامة", type: "public", address: "", phone: "", deptId: "d" }]);
    expect(g["2026-11-01"]?.["s"]).toBe("خاصة");
    expect(g["2026-11-02"]?.["s"]).toBe("عامة");
    expect(g["2026-11-04"]?.["s"]).toBe(OFF);
    expect(g["2026-11-05"]?.["s"]).toBe(MEETING);
  });
  it("uses public schools immediately when the supervisor has no private school", () => {
    const g = autoDistribute(settings, dept,
      [{ id: "s", deptId: "d", name: "", job: "", decision: "", code: "", phone: "", nationalId: "", qualification: "", qualDate: "", workDays: [0, 1, 2, 3, 4], privateSchoolIds: [] }],
      [{ id: "u", name: "مدرسة عامة", type: "public", address: "", phone: "", deptId: "d" }]);
    expect(g["2026-11-01"]?.["s"]).toBe("مدرسة عامة");
  });
  it("keeps each supervisor's private schools separate", () => {
    const g = autoDistribute(settings, dept, [
      { id: "s1", deptId: "d", name: "", job: "", decision: "", code: "", phone: "", nationalId: "", qualification: "", qualDate: "", workDays: [0], privateSchoolIds: ["p1"] },
      { id: "s2", deptId: "d", name: "", job: "", decision: "", code: "", phone: "", nationalId: "", qualification: "", qualDate: "", workDays: [0], privateSchoolIds: ["p2"] },
    ], [
      { id: "p1", name: "خاصة أولى", type: "public", address: "", phone: "", deptId: "d" },
      { id: "p2", name: "خاصة ثانية", type: "public", address: "", phone: "", deptId: "d" },
      { id: "u", name: "عامة", type: "public", address: "", phone: "", deptId: "d" },
    ]);
    expect(g["2026-11-01"]?.["s1"]).toBe("خاصة أولى");
    expect(g["2026-11-01"]?.["s2"]).toBe("خاصة ثانية");
  });
});

describe("redistribution and meetings", () => {
  const sup = { id: "s", deptId: "d", name: "", job: "", decision: "", code: "", phone: "", nationalId: "", qualification: "", qualDate: "", workDays: [0, 1, 2, 3, 4, 6], privateSchoolIds: [] };
  const schools = ["أ", "ب", "ج"].map((n) => ({ id: n, name: n, type: "public" as const, address: "", phone: "", deptId: "d" }));
  it("changes the plan on each redistribution", () => {
    expect(autoDistribute(settings, dept, [sup], schools, 1)["2026-11-01"]?.["s"]).not.toBe(autoDistribute(settings, dept, [sup], schools, 0)["2026-11-01"]?.["s"]);
  });
  it("keeps the meeting day even on an off Saturday", () => {
    const g = autoDistribute(settings, { ...dept, meetingDay: 6 }, [sup], schools);
    expect(g["2026-11-07"]?.["s"]).toBe(MEETING);
  });
  it("starts with schools that were not visited in the previous month", () => {
    const sup = { id: "s", deptId: "d", name: "", job: "", decision: "", code: "", phone: "", nationalId: "", qualification: "", qualDate: "", workDays: [0, 1, 2, 3, 4], privateSchoolIds: [] };
    const list = ["أ", "ب", "ج"].map((name) => ({ id: name, name, type: "public" as const, address: "", phone: "", deptId: "d" }));
    const g = autoDistribute(settings, dept, [sup], list, 0, { "2026-10-01": { s: "أ" }, "2026-10-04": { s: "ب" } });
    expect(g["2026-11-01"]?.["s"]).toBe("ج");
    expect(g["2026-11-02"]?.["s"]).toBe("أ");
  });
  it("takes the previous plan from another month of the same department", () => {
    const base = { sent: true };
    const found = previousMonthGrid([
      { ...base, id: "1", deptId: "d", month: "مارس", createdAt: "2027-03-01T00:00:00Z", grid: { a: {} } },
      { ...base, id: "2", deptId: "d", month: "فبراير", createdAt: "2027-02-01T00:00:00Z", grid: { b: {} } },
      { ...base, id: "3", deptId: "d", month: "يناير", createdAt: "2027-01-01T00:00:00Z", grid: { c: {} } },
      { ...base, id: "4", deptId: "x", month: "فبراير", createdAt: "2027-02-20T00:00:00Z", grid: { z: {} } },
    ], "d", "مارس");
    expect(found).toEqual({ b: {} });
    expect(previousMonthGrid([], "d", "مارس")).toBeUndefined();
  });
});
