export type MeetingFreq = "weekly" | "biweekly" | "none";
export interface Department {
  id: string; name: string; password: string; firstSupervisor: string; academicYear: string;
  saturdayWork: boolean; meetingDay: number; meetingFreq: MeetingFreq; holidays: string[];
}
export interface School { id: string; name: string; type: "private" | "public"; address: string; phone: string; deptId: string }
export interface Supervisor {
  id: string; deptId: string; name: string; job: string; decision: string; code: string; phone: string;
  nationalId: string; qualification: string; qualDate: string; workDays: number[]; privateSchoolIds: string[];
}
export interface Settings {
  adminName: string; startDate: string; endDate: string; month: string; holidays: string[];
  designer: string; followupManager: string; generalManager: string; copyright: string;
}
export type Grid = Record<string, Record<string, string>>;
export interface Distribution { id: string; deptId: string; month: string; createdAt: string; sent: boolean; grid: Grid }
export interface Notice { id: string; deptId: string; text: string; at: string; read: boolean }
export interface ArchiveItem { id: string; kind: "department" | "school" | "supervisor" | "distribution"; label: string; data: unknown; at: string }
export interface Backup { id: string; at: string; data: string; auto: boolean }
export interface DB {
  settings: Settings; departments: Department[]; schools: School[]; supervisors: Supervisor[];
  distributions: Distribution[]; notices: Notice[]; archive: ArchiveItem[]; backups: Backup[]; autoBackup: boolean;
}
export const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
