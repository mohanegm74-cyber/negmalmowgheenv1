import { useSyncExternalStore } from "react";
import type { DB } from "./types";

const KEY = "negm-v1-db";
export const uid = () => Math.random().toString(36).slice(2, 10);
export const pin = () => String(Math.floor(1000 + Math.random() * 9000));

const initial: DB = {
  settings: {
    adminName: "إدارة أبوحماد التعليمية", startDate: "", endDate: "", month: "", holidays: [],
    designer: "محمد نجم", followupManager: "مدير المتابعة", generalManager: "المدير العام",
    copyright: "وكيل أول وزارة التربية والتعليم بالشرقية الأستاذ محمد رمضان غريب",
  },
  departments: [], schools: [], supervisors: [], distributions: [], notices: [], archive: [], backups: [], autoBackup: false,
};

let cache: DB = initial;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) cache = { ...initial, ...JSON.parse(raw) }; } catch { /* ignore */ }
  // Live sync between open windows/tabs
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && e.newValue) { cache = { ...initial, ...JSON.parse(e.newValue) }; listeners.forEach((l) => l()); }
  });
}

export function getDB(): DB { load(); return cache; }
export function setDB(fn: (db: DB) => DB) {
  load();
  cache = fn(cache);
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}
export function useDB(): DB {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    getDB,
    () => initial,
  );
}

export type Session = { role: "admin" } | { role: "dept"; deptId: string };
export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(sessionStorage.getItem("negm-session") || "null"); } catch { return null; }
}
export function setSession(s: Session | null) {
  if (s) sessionStorage.setItem("negm-session", JSON.stringify(s)); else sessionStorage.removeItem("negm-session");
}
