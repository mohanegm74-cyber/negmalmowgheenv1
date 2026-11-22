import type { DB } from "@/lib/types";
import { emptySupervisor } from "@/lib/management";

export function fixtureDB(): DB {
  return {
    settings: { adminName: "إدارة الاختبار", startDate: "2026-11-01", endDate: "2026-11-02", month: "نوفمبر", holidays: [], designer: "", followupManager: "", generalManager: "", copyright: "" },
    departments: ["d1", "d2"].map((id, i) => ({ id, name: i ? "الرياضيات" : "العربية", password: "", firstSupervisor: "", academicYear: "", saturdayWork: false, meetingDay: 4, meetingFreq: "none", holidays: [] })),
    schools: [
      { id: "school1", deptId: "d1", name: "النور", type: "public", address: "", phone: "" },
      { id: "school2", deptId: "d1", name: "الأمل", type: "public", address: "", phone: "" },
      { id: "school3", deptId: "d2", name: "النور", type: "public", address: "", phone: "" },
    ],
    supervisors: [
      { ...emptySupervisor("d1"), id: "sup1", name: "أحمد", privateSchoolIds: ["school1"] },
      { ...emptySupervisor("d2"), id: "sup2", name: "محمود", privateSchoolIds: ["school3"] },
    ],
    distributions: [
      { id: "new1", deptId: "d1", month: "نوفمبر", createdAt: "2026-11-02T12:00:00Z", sent: true, grid: { "2026-11-01": { sup1: "النور" }, "2026-11-02": { sup1: "الأمل" } } },
      { id: "old1", deptId: "d1", month: "أكتوبر", createdAt: "2026-10-01T12:00:00Z", sent: true, grid: { "2026-10-01": { sup1: "القديمة" } } },
      { id: "new2", deptId: "d2", month: "نوفمبر", createdAt: "2026-11-02T12:00:00Z", sent: true, grid: { "2026-11-01": { sup2: "النور" } } },
    ],
    notices: [], archive: [], backups: [], autoBackup: false,
  };
}