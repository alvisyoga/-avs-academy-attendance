import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// ID akun Manager utama AVS Academy.
// Hanya akun ini yang boleh membuat Manager tambahan.
const PRIMARY_MANAGER_ID = "f48cdd57-ba33-48d8-b7ae-abbe47cb4d09";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method tidak diizinkan." }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Sesi login tidak ditemukan." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) {
      return json({ error: "Sesi login tidak valid." }, 401);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: manager, error: managerError } = await admin
      .from("profiles")
      .select("role,is_active")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (
      managerError ||
      manager?.role !== "manager" ||
      manager?.is_active !== true
    ) {
      return json({ error: "Hanya manager aktif yang boleh mengelola akun." }, 403);
    }

    const body = await req.json();
    const action = body?.action;

    // Pembuatan akun Manager hanya boleh dilakukan oleh Manager utama.
    if (action === "create_manager" && userData.user.id !== PRIMARY_MANAGER_ID) {
      return json({ error: "Hanya Manager utama yang boleh membuat akun Manager." }, 403);
    }

    if (action === "create" || action === "create_manager") {
      const role = action === "create_manager" ? "manager" : "pelatih";
      const fullName = String(body.full_name ?? "").trim();
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");

      if (!fullName || !email || password.length < 8) {
        return json({ error: "Nama, email, dan kata sandi minimal 8 karakter wajib diisi." }, 400);
      }

      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

      if (createError || !created.user) {
        return json({ error: createError?.message ?? "Gagal membuat akun." }, 400);
      }

      const { error: profileError } = await admin.from("profiles").insert({
        id: created.user.id,
        full_name: fullName,
        role,
        is_active: true,
      });

      if (profileError) {
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: `Profil gagal dibuat: ${profileError.message}` }, 400);
      }

      return json({
        message: role === "manager"
          ? "Akun Manager berhasil dibuat."
          : "Akun pelatih berhasil dibuat.",
        account: {
          id: created.user.id,
          full_name: fullName,
          email,
          role,
          is_active: true,
        },
      });
    }

    if (action === "set_active") {
      const coachId = String(body.coach_id ?? "");
      const isActive = body.is_active;

      if (!coachId || typeof isActive !== "boolean") {
        return json({ error: "ID pelatih dan status aktif wajib diisi." }, 400);
      }

      const { data: target, error: targetError } = await admin
        .from("profiles")
        .select("id,role")
        .eq("id", coachId)
        .maybeSingle();

      if (targetError || !target || target.role !== "pelatih") {
        return json({ error: "Data pelatih tidak ditemukan." }, 404);
      }

      const { error: updateError } = await admin
        .from("profiles")
        .update({ is_active: isActive })
        .eq("id", coachId);

      if (updateError) return json({ error: updateError.message }, 400);

      return json({
        message: isActive ? "Pelatih diaktifkan." : "Pelatih dinonaktifkan.",
      });
    }

    return json({ error: "Aksi tidak dikenal." }, 400);
  } catch (error) {
    return json({
      error: error instanceof Error ? error.message : "Terjadi kesalahan server.",
    }, 500);
  }
});
