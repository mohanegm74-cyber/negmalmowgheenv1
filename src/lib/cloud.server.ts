import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function findAuthUser(email: string) {
  const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw new Error("تعذر الوصول إلى حسابات النظام");
  return { supabaseAdmin, user: data.users.find((candidate) => candidate.email === email) };
}

/** The admin account is located by its role, so changing its email keeps it unique. */
export async function findAdminUser() {
  const { data: roles, error } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin").limit(1);
  if (error) throw new Error("تعذر الوصول إلى حسابات النظام");
  const id = roles?.[0]?.user_id;
  if (!id) return { supabaseAdmin, user: undefined };
  const { data } = await supabaseAdmin.auth.admin.getUserById(id);
  return { supabaseAdmin, user: data.user ?? undefined };
}

export function publicAuthClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
}
