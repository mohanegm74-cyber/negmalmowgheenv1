import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Archive, BarChart3, Building2, DatabaseBackup, FileText, School, Settings, Shuffle, Users } from "lucide-react";
import { Shell } from "@/components/negm/Shell";
import { Reports, SchoolsManager } from "@/components/negm/shared";
import { AdminAccountPanel, ArchiveTab, BackupTab, DepartmentsTab, DistributionTab, SettingsTab, StatsTab, SupervisorsReportTab, SupervisorsTab, maybeAutoBackup } from "@/components/negm/AdminTabs";
import { useCloudSession } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [
    { title: "واجهة الإدارة — Negm V1" }, { name: "description", content: "إدارة الأقسام والموجهين والمدارس والتوزيع الآلي لإدارة أبوحماد التعليمية." },
    { property: "og:title", content: "واجهة الإدارة — Negm V1" }, { property: "og:description", content: "لوحة إدارة خطوط سير الموجهين." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Admin,
});

const tabs = [
  { key: "settings", label: "الإعدادات", icon: Settings }, { key: "depts", label: "الأقسام", icon: Building2 },
  { key: "manageSups", label: "إدارة الموجهين", icon: Users }, { key: "sups", label: "تقرير بيانات الموجهين", icon: Users }, { key: "schools", label: "المدارس", icon: School },
  { key: "dist", label: "التوزيع الآلي", icon: Shuffle }, { key: "reports", label: "التقارير", icon: FileText },
  { key: "archive", label: "الأرشيف", icon: Archive }, { key: "stats", label: "الإحصائيات", icon: BarChart3 },
  { key: "backup", label: "النسخ الاحتياطي", icon: DatabaseBackup },
];

function Admin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("settings");
  const { ready, session, error } = useCloudSession("admin");

  useEffect(() => {
    if (ready && !session) {
      if (error) toast.error(error);
      void navigate({ to: "/" });
    }
  }, [ready, session, error, navigate]);

  useEffect(() => {
    if (session?.role === "admin") maybeAutoBackup();
  }, [session]);

  if (!ready || !session) return <div className="grid min-h-screen place-items-center bg-background font-bold text-navy">جارٍ تحميل بيانات الإدارة…</div>;

  return (
    <Shell title="نظام Negm V1 — واجهة الإدارة" subtitle="إدارة أبوحماد التعليمية" tabs={tabs} active={tab} onTab={setTab}>
      {tab === "settings" && <><SettingsTab /><AdminAccountPanel /></>}{tab === "depts" && <DepartmentsTab />}{tab === "sups" && <SupervisorsReportTab />}{tab === "manageSups" && <SupervisorsTab />}
      {tab === "schools" && <SchoolsManager allowDeptPick />}{tab === "dist" && <DistributionTab />}{tab === "reports" && <Reports />}
      {tab === "archive" && <ArchiveTab />}{tab === "stats" && <StatsTab />}{tab === "backup" && <BackupTab />}
    </Shell>
  );
}
