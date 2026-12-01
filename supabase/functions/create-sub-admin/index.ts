import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://invitation.vexoralabs.com.lk",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return response({ error: "Authentication required" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (!url || !anonKey || !serviceKey) return response({ error: "Server environment is incomplete" }, 500);

  const callerClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !callerData.user) return response({ error: "Invalid session" }, 401);

  const adminClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: callerProfile, error: profileError } = await adminClient
    .from("profiles").select("role").eq("id", callerData.user.id).single();
  if (profileError || callerProfile?.role !== "super_admin") {
    return response({ error: "Only a super administrator can create sub-admins" }, 403);
  }

  let payload: { email?: string; full_name?: string };
  try { payload = await req.json(); } catch { return response({ error: "Invalid JSON body" }, 400); }
  const email = String(payload.email || "").trim().toLowerCase();
  const fullName = String(payload.full_name || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length < 2 || fullName.length > 120) {
    return response({ error: "Enter a valid email and a name (2–120 characters)" }, 400);
  }

  const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
    redirectTo: "https://invitation.vexoralabs.com.lk/pages/login.html",
  });
  if (inviteError || !invited.user) return response({ error: inviteError?.message || "Unable to invite user" }, 400);

  const { error: updateError } = await adminClient.from("profiles").upsert({
    id: invited.user.id,
    full_name: fullName,
    email,
    role: "admin",
    admin_created_by: callerData.user.id,
  }, { onConflict: "id" });

  if (updateError) {
    await adminClient.auth.admin.deleteUser(invited.user.id);
    return response({ error: "Invite was rolled back because the staff profile could not be created: " + updateError.message }, 500);
  }

  return response({ success: true, message: "Sub-admin invitation sent", email });
});
