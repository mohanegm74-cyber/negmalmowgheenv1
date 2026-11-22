import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { fixtureDB } from "@/test/negm-fixture";
import type { DB } from "@/lib/types";

const store = vi.hoisted(() => ({ db: null as DB | null, fresh: null as DB | null, refresh: vi.fn(), save: vi.fn(), print: vi.fn(), listeners: new Set<() => void>() }));
vi.mock("@/lib/store", async () => {
  const React = await import("react");
  const getDB = () => { if (!store.db) throw new Error("Missing test DB"); return store.db; };
  return {
    useDB: () => React.useSyncExternalStore((listener) => { store.listeners.add(listener); return () => { store.listeners.delete(listener); }; }, getDB, getDB),
    getDB,
    refreshDB: async () => { store.refresh(); if (!store.fresh) throw new Error("Missing fresh data"); store.db = store.fresh; store.listeners.forEach((listener) => listener()); return store.fresh; },
    setDB: async (fn: (db: DB) => DB) => { store.db = fn(getDB()); store.save(); store.listeners.forEach((listener) => listener()); },
    uid: () => crypto.randomUUID(), pin: () => "1234", whenSaved: async () => {}, logout: async () => {},
  };
});
import { DistributionTab, SupervisorsTab } from "./AdminTabs";
import { Reports, SchoolsManager } from "./shared";

beforeEach(() => {
  store.db = fixtureDB(); store.fresh = fixtureDB();
  store.refresh.mockClear(); store.save.mockClear(); store.print.mockClear();
  vi.spyOn(window, "print").mockImplementation(store.print);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); store.listeners.clear(); });

describe("management workflows", () => {
  it("redistributes every time using the latest supervisor selections and working days", async () => {
    render(<DistributionTab />);
    fireEvent.click(screen.getByRole("button", { name: "إعادة التوزيع" }));
    await waitFor(() => expect(store.refresh).toHaveBeenCalledTimes(1));
    await screen.findByRole("button", { name: "بدء التوزيع الآلي" });
    const fresh = fixtureDB();
    fresh.supervisors = fresh.supervisors.map((sup) => sup.id === "sup1" ? { ...sup, workDays: [1], privateSchoolIds: ["school2"] } : sup);
    store.fresh = fresh;
    fireEvent.click(screen.getByRole("button", { name: "إعادة التوزيع" }));
    await waitFor(() => expect(store.refresh).toHaveBeenCalledTimes(2));
    await screen.findByRole("button", { name: "بدء التوزيع الآلي" });
    fireEvent.click(screen.getByRole("button", { name: "حفظ التوزيع" }));
    await waitFor(() => expect(store.save).toHaveBeenCalled());
    expect(store.db?.distributions[0]?.grid).toEqual({ "2026-11-01": { sup1: "—" }, "2026-11-02": { sup1: "الأمل" } });
  });
  it("adds individual and multiline supervisors from the administration page", async () => {
    render(<SupervisorsTab />);
    fireEvent.change(screen.getByPlaceholderText("الاسم"), { target: { value: "سارة" } });
    fireEvent.click(screen.getByRole("button", { name: /^حفظ$/ }));
    await waitFor(() => expect(store.db?.supervisors.some((sup) => sup.name === "سارة" && sup.deptId === "d1")).toBe(true));
    fireEvent.change(screen.getByLabelText("الموجهون كل في سطر"), { target: { value: "علي\nمنى" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ الكل" }));
    await waitFor(() => expect(store.db?.supervisors.filter((sup) => ["علي", "منى"].includes(sup.name)).map((sup) => sup.deptId)).toEqual(["d1", "d1"]));
  });
  it("does not generate a new distribution from stale data when cloud refresh fails", async () => {
    store.refresh.mockImplementationOnce(() => { throw new Error("Offline"); });
    render(<DistributionTab />);
    fireEvent.click(screen.getByRole("button", { name: "إعادة التوزيع" }));
    await screen.findByRole("button", { name: "بدء التوزيع الآلي" });
    fireEvent.click(screen.getByRole("button", { name: "حفظ التوزيع" }));
    expect(store.save).not.toHaveBeenCalled();
    expect(store.db?.distributions[0]?.id).toBe("new1");
  });
  it("requires confirmation before deleting all schools in the selected scope", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<SchoolsManager allowDeptPick />);
    fireEvent.change(screen.getByLabelText("نطاق المدارس"), { target: { value: "d1" } });
    fireEvent.click(screen.getByRole("button", { name: "حذف الكل" }));
    expect(store.save).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "حذف الكل" }));
    await waitFor(() => expect(store.db?.schools.map((school) => school.id)).toEqual(["school3"]));
    expect(store.db?.archive).toHaveLength(2);
  });
  it("searches a school plan and sends the selected report to printing", async () => {
    render(<Reports />);
    fireEvent.change(screen.getByLabelText("نوع التقرير"), { target: { value: "school-plan" } });
    fireEvent.change(screen.getByLabelText("مدرسة التقرير"), { target: { value: "school1" } });
    fireEvent.change(screen.getByLabelText("بحث التقارير"), { target: { value: "أحمد" } });
    const target = document.getElementById("report-print");
    if (!target) throw new Error("Missing selected report");
    expect(within(target).getByRole("cell", { name: "أحمد" })).toBeInTheDocument();
    expect(within(target).queryByRole("cell", { name: "محمود" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "طباعة التقرير" }));
    expect(store.print).toHaveBeenCalledTimes(1);
  });
});