import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ADMIN_EMAIL, cloudPassword, departmentEmail } from "./cloud-auth";

export const ensureAdminAccount = createServerFn({ method: "POST" }).handler(async () => {
  const { findAdminUser } = await import("./cloud.server");
  const { supabaseAdmin, user: existing } = await findAdminUser();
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

export const adminSignIn = createServerFn({ method: "POST" })
  .inputValidator((input: { username: string; password: string }) => {
    if (typeof input.username !== "string" || typeof input.password !== "string" || input.username.length > 100 || input.password.length > 200) throw new Error("بيانات الدخول غير صحيحة");
    return input;
  })
  .handler(async ({ data }) => {
    const { findAdminUser, publicAuthClient } = await import("./cloud.server");
    const { user } = await findAdminUser();
    const username = (user?.user_metadata?.["username"] as string | undefined) ?? "admin";
    if (!user?.email || data.username.trim() !== username) throw new Error("بيانات الدخول غير صحيحة");
    const { data: signed, error } = await publicAuthClient().auth.signInWithPassword({ email: user.email, password: cloudPassword("admin", data.password) });
    if (error || !signed.session) throw new Error("بيانات الدخول غير صحيحة");
    return { access_token: signed.session.access_token, refresh_token: signed.session.refresh_token };
  });

export const getAdminAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("هذه العملية متاحة للإدارة فقط");
    const { data } = await context.supabase.auth.getUser();
    const email = data.user?.email ?? "";
    return { username: (data.user?.user_metadata?.["username"] as string | undefined) ?? "admin", email: email.endsWith("@negm.local") ? "" : email };
  });

export const updateAdminAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { username: string; email: string; currentPassword: string; newPassword: string }) => {
    if (!/^[\p{L}\p{N}_.-]{3,40}$/u.test(input.username?.trim() ?? "")) throw new Error("اسم المستخدم من 3 إلى 40 حرفاً بدون مسافات");
    if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new Error("البريد الإلكتروني غير صالح");
    if (input.newPassword && input.newPassword.length < 6) throw new Error("كلمة المرور الجديدة 6 أحرف على الأقل");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("هذه العملية متاحة للإدارة فقط");
    const { supabaseAdmin, publicAuthClient } = await import("./cloud.server").then(async (m) => ({ ...m, supabaseAdmin: (await m.findAdminUser()).supabaseAdmin }));
    const { data: me } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    if (!me.user?.email) throw new Error("تعذر الوصول إلى حساب الإدارة");
    const check = await publicAuthClient().auth.signInWithPassword({ email: me.user.email, password: cloudPassword("admin", data.currentPassword) });
    if (check.error) throw new Error("كلمة المرور الحالية غير صحيحة");
    const email = data.email.trim().toLowerCase() || me.user.email;
    const { error } = await supabaseAdmin.auth.admin.updateUserById(context.userId, {
      email, email_confirm: true,
      user_metadata: { ...me.user.user_metadata, username: data.username.trim() },
      ...(data.newPassword ? { password: cloudPassword("admin", data.newPassword) } : {}),
    });
    if (error) throw new Error(error.message.includes("already") ? "هذا البريد مستخدم لحساب آخر" : "تعذر حفظ بيانات الحساب");
    return { ok: true };
  });
