import { describe, expect, it } from "vitest";
import { generalSchools, selectedSchools } from "./schools";
import type { School } from "./types";

const schools: School[] = [
  { id: "legacy", name: "النور", type: "private", deptId: "d", address: "الشرقية", phone: "0550000000" },
  { id: "general", name: "الأمل", type: "public", deptId: "d", address: "", phone: "" },
  { id: "other", name: "مدرسة قسم آخر", type: "public", deptId: "other", address: "", phone: "" },
];

describe("supervisor school selection", () => {
  it("treats every school as general without losing its existing details", () => {
    expect(generalSchools(schools)).toEqual(schools.map((school) => ({ ...school, type: "public" })));
    expect(generalSchools(schools).map((school) => school.type)).toEqual(["public", "public", "public"]);
  });
  it("lets the supervisor select any general school in their department", () => {
    expect(selectedSchools({ deptId: "d", privateSchoolIds: ["general"] }, schools).map((school) => school.id)).toEqual(["general"]);
  });
  it("preserves old selections after removing the legacy private category", () => {
    expect(selectedSchools({ deptId: "d", privateSchoolIds: ["legacy"] }, generalSchools(schools)).map((school) => school.id)).toEqual(["legacy"]);
  });
  it("rejects missing schools and schools outside the supervisor department", () => {
    expect(selectedSchools({ deptId: "d", privateSchoolIds: ["other", "missing", "general"] }, schools).map((school) => school.id)).toEqual(["general"]);
  });
});