import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ADMIN_EMAIL, cloudPassword, departmentEmail } from "./cloud-auth";

export const ensureAdminAccount = createServerFn({ method: "POST" }).handler(async () => {
  const { findAuthUser } = await import("./cloud.server");
  const { supabaseAdmin, user: existing } = await findAuthUser(ADMIN_EMAIL);
  let userId = existing?.id;
  if (!userId) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: cloudPassword("admin", "1234"),
      email_confirm: true,
    });
    if (error) throw new Error("تعذر تجهيز حساب الإدارة");
    userId = data.user.id;
  }
  const { error: roleError } = await supabaseAdmin.from("user_roles").upsert(
    { user_id: userId, role: "admin" },
    { onConflict: "user_id,role", ignoreDuplicates: true },
  );
  if (roleError) throw new Error("تعذر تجهيز صلاحية الإدارة");
  const { error: settingsError } = await supabaseAdmin.from("settings").upsert(
    { id: true },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (settingsError) throw new Error("تعذر تجهيز إعدادات النظام");
  return { ready: true };
});

export const syncDepartmentAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; password: string }) => {
    if (!/^[A-Za-z0-9]{2,64}$/.test(input.id) || !/^\d{4}$/.test(input.password)) {
      throw new Error("بيانات حساب القسم غير صالحة");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleCheckError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleCheckError || !isAdmin) throw new Error("هذه العملية متاحة للإدارة فقط");

    const email = departmentEmail(data.id);
    const { findAuthUser } = await import("./cloud.server");
    const { supabaseAdmin, user: existing } = await findAuthUser(email);
    let userId = existing?.id;
    if (userId) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        password: cloudPassword("dept", data.password),
      });
      if (error) throw new Error("تعذر تحديث الرقم السري للقسم");
    } else {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: cloudPassword("dept", data.password),
        email_confirm: true,
      });
      if (error) throw new Error("تعذر إنشاء حساب القسم");
      userId = created.user.id;
    }
    const { error } = await supabaseAdmin.from("user_roles").upsert(
      { user_id: userId, role: "dept" },
      { onConflict: "user_id,role", ignoreDuplicates: true },
    );
    if (error) throw new Error("تعذر حفظ صلاحية القسم");
    return { ready: true };
  });
