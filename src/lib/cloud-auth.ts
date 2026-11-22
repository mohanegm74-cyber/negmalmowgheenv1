export const ADMIN_EMAIL = "admin@negm.local";

export function departmentEmail(deptId: string) {
  return `dept-${deptId}@negm.local`;
}

export function departmentIdFromEmail(email: string | undefined) {
  if (!email) return null;
  const match = /^dept-([A-Za-z0-9]+)@negm\.local$/.exec(email);
  return match?.[1] ?? null;
}

/** The short visible PIN is mapped to a strong credential used by Cloud Auth. */
export function cloudPassword(kind: "admin" | "dept", pin: string) {
  return `NegmV1|${kind}|${pin}|shared-access-2026!`;
}
