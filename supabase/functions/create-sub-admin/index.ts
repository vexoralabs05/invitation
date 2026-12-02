import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const appBaseUrl = Deno.env.get("APP_BASE_URL") || "https://invitation.vexoralabs.com.lk";
const allowedOrigins = (Deno.env.get("ALLOWED_ORIGINS") || appBaseUrl)
  .split(",").map((origin) => origin.trim()).filter(Boolean);

const corsHeadersFor = (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  const allowedOrigin = allowedOrigins.includes(origin) ? origin : "null";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};

const response = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersFor(req), "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: !origin || allowedOrigins.includes(origin) ? 200 : 403,
      headers: corsHeadersFor(req),
    });
  }
  if (origin && !allowedOrigins.includes(origin)) return response(req, { error: "Origin not allowed" }, 403);
  if (req.method !== "POST") return response(req, { error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return response(req, { error: "Authentication required" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (!url || !anonKey || !serviceKey) return response(req, { error: "Server environment is incomplete" }, 500);

  const callerClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !callerData.user) return response(req, { error: "Invalid session" }, 401);

  const adminClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: callerProfile, error: profileError } = await adminClient
    .from("profiles").select("role").eq("id", callerData.user.id).single();
  if (profileError || callerProfile?.role !== "super_admin") {
    return response(req, { error: "Only a super administrator can create sub-admins" }, 403);
  }

  let payload: { email?: string; full_name?: string };
  try { payload = await req.json(); } catch { return response(req, { error: "Invalid JSON body" }, 400); }
  const email = String(payload.email || "").trim().toLowerCase();
  const fullName = String(payload.full_name || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length < 2 || fullName.length > 120) {
    return response(req, { error: "Enter a valid email and a name (2–120 characters)" }, 400);
  }

  const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
    redirectTo: new URL("/pages/reset-password.html", appBaseUrl).toString(),
  });
  if (inviteError || !invited.user) return response(req, { error: inviteError?.message || "Unable to invite user" }, 400);

  const { error: updateError } = await adminClient.from("profiles").upsert({
    id: invited.user.id,
    full_name: fullName,
    email,
    role: "admin",
    admin_created_by: callerData.user.id,
  }, { onConflict: "id" });

  if (updateError) {
    await adminClient.auth.admin.deleteUser(invited.user.id);
    return response(req, { error: "Invite was rolled back because the staff profile could not be created: " + updateError.message }, 500);
  }

  return response(req, { success: true, message: "Sub-admin invitation sent", email });
});
