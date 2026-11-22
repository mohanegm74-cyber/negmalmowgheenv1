import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function findAuthUser(email: string) {
  const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw new Error("تعذر الوصول إلى حسابات النظام");
  return { supabaseAdmin, user: data.users.find((candidate) => candidate.email === email) };
}
