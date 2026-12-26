// ============================================================
//  Mindivora — إنشاء حساب طالب أو مدرس من أدمن الموقع مباشرة
//  الحساب يقدر يبقى مدرس وأدمن معًا (تحديث 5): صفة المدرس
//  is_teacher إضافية، فتعيين الأدمن ما بيشيلش المدرس ولا العكس.
//  Edge Function بتتلزق مرة واحدة في Supabase > Edge Functions
//  (الخطوات بالعربي في supabase/PORTAL-README-AR.md)
//
//  الأمان:
//  - مفتاح service_role موجود هنا بس على سيرفر Supabase،
//    ومش بيظهر في الموقع ولا عند أي زائر.
//  - الدالة بتتحقق إن اللي بيندهها أدمن (role = admin في profiles)
//    قبل ما تنشئ أي حساب، فالطالب أو الزائر ما يقدرش يستخدمها.
//  - الحساب بيتنشأ مؤكد تلقائيًا (email_confirm) فالطالب يدخل
//    على طول، والتسجيل الذاتي العام يفضل مقفول زي ما هو.
// ============================================================
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method-not-allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // 1) مين اللي بينده الدالة؟ لازم يكون مسجل دخوله.
  const authHeader = req.headers.get("Authorization") ?? "";
  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !callerData.user) {
    return json({ error: "not-signed-in", message: "لازم تسجل دخولك كأدمن الأول." }, 401);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 2) لازم يكون أدمن فعلًا (role = admin)، مش أي حساب طالب.
  const callerEmail = (callerData.user.email ?? "").toLowerCase();
  let { data: callerProfile, error: callerProfileError } = await admin
    .from("profiles")
    .select("id, role")
    .eq("user_id", callerData.user.id)
    .maybeSingle();
  if (!callerProfile) {
    const byEmail = await admin
      .from("profiles")
      .select("id, role")
      .eq("email", callerEmail)
      .maybeSingle();
    callerProfile = byEmail.data;
  }
  if (!callerProfile || callerProfile.role !== "admin") {
    return json({ error: "not-admin", message: `الحساب ده مش أدمن (${callerEmail})، فمش مسموح له ينشئ حسابات طلاب. ${callerProfileError ? callerProfileError.message : ""}` }, 403);
  }

  // 3) بيانات الحساب من فورم الأدمن (طالب افتراضيًا، أو مدرس بـ role=teacher).
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "bad-json" }, 400); }
  // فحص قدرة: الموقع بيتأكد إن النسخة دي محدثة قبل إنشاء حساب مدرس،
  // عشان النسخة القديمة ما تعملوش طالب بالغلط.
  if (body.ping === true) {
    return json({ ok: true, supports_teacher: true, supports_dual_teacher: true });
  }
  const wantsTeacher = body.role === "teacher";
  // مدرس + أدمن في نفس الحساب لو الأدمن اختار كده من الفورم.
  const role = wantsTeacher && body.make_admin === true ? "admin"
    : wantsTeacher ? "teacher" : "student";
  const roleLabel = wantsTeacher ? "المدرس" : "الطالب";
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const name = String(body.name ?? "").trim();
  if (!email || !email.includes("@")) {
    return json({ error: "bad-email", message: `اكتب إيميل صحيح لـ${roleLabel}.` }, 400);
  }
  if (password.length < 6) {
    return json({ error: "weak-password", message: "الباسورد لازم يكون 6 حروف على الأقل." }, 400);
  }
  if (!name) {
    return json({ error: "bad-name", message: `اكتب اسم ${roleLabel}.` }, 400);
  }

  // 4) إنشاء حساب الدخول مؤكدًا على طول، أو تحديث باسورده لو موجود.
  let userId: string | null = null;
  let alreadyExisted = false;
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { name, role },
  });
  if (created?.user) {
    userId = created.user.id;
  } else {
    // الإيميل موجود أصلًا؟ نلاقيه ونحدث باسورده ونربطه بالطالب.
    const msg = (createError?.message ?? "").toLowerCase();
    if (!msg.includes("already") && !msg.includes("exists") && !msg.includes("registered")) {
      return json({ error: "create-failed", message: "ما قدرتش أنشئ الحساب، جرب تاني." }, 500);
    }
    alreadyExisted = true;
    for (let page = 1; page <= 20 && !userId; page++) {
      const { data: list } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      const found = list?.users.find((u) => (u.email ?? "").toLowerCase() === email);
      if (found) userId = found.id;
      if (!list || list.users.length < 200) break;
    }
    if (!userId) {
      return json({ error: "exists-not-found", message: "الإيميل ده مسجل أصلًا بس ما عرفتش أوصله، جرب إيميل تاني." }, 409);
    }
    const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
      password, email_confirm: true,
    });
    if (updateError) {
      return json({ error: "update-failed", message: "الحساب موجود بس ما قدرتش أحدّث باسورده." }, 500);
    }
  }

  // 5) بروفايل الحساب (إنشاء أو ربط بالموجود).
  // الدور المزدوج (تحديث 5): حساب أدمن موجود يقدر يتعين مدرس كمان
  // من غير ما يفقد الأدمن، وحساب مدرس يقدر يبقى أدمن كمان.
  const { data: existingProfile } = await admin
    .from("profiles").select("id, role, is_teacher").eq("email", email).maybeSingle()
    .then((r) => r.error
      ? admin.from("profiles").select("id, role").eq("email", email).maybeSingle()
      : r);
  if (existingProfile && !wantsTeacher && existingProfile.role !== "student") {
    return json({
      error: "role-mismatch",
      message: existingProfile.role === "admin"
        ? "الإيميل ده حساب أدمن، ما ينفعش يبقى طالب. استخدم إيميل تاني للطالب."
        : "الإيميل ده مسجل كمدرس أصلًا، استخدم إيميل تاني للطالب.",
    }, 409);
  }
  // الدور النهائي: ما ننزّلش أدمن موجود لمدرس، وما نمسش دور طالب
  // اتعين مدرس كمان (يفضل طالب + مدرس).
  const finalRole = existingProfile?.role === "admin" ? "admin"
    : wantsTeacher && body.make_admin === true ? "admin"
    : existingProfile ? existingProfile.role
    : role;
  const profileFields: Record<string, unknown> = {
    user_id: userId, email, role: finalRole, name,
    // صفة المدرس: تتفعل للمدرس، وما تتطفيش لو الحساب كان مدرس قبل كده.
    is_teacher: wantsTeacher || existingProfile?.is_teacher === true,
    parent_name: String(body.parent_name ?? ""),
    parent_phone: String(body.parent_phone ?? ""),
    // الباسورد بيتحفظ عشان الأدمن يشوفه جنب اسم الطالب وإيميله.
    // العمود محمي في قاعدة البيانات: الأدمن بس يقراه بالدالة المخصصة.
    login_password: password,
  };
  const saveProfile = (fields: Record<string, unknown>) => existingProfile
    ? admin.from("profiles").update(fields).eq("id", existingProfile.id).select("id").single()
    : admin.from("profiles").insert(fields).select("id").single();
  let { data: profile, error: profileError } = await saveProfile(profileFields);
  if (profileError && /login_password|is_teacher|column|schema cache/i.test(profileError.message ?? "")) {
    // عمود الباسورد أو صفة المدرس لسه مش موجودين (portal-update-5.sql
    // ما اتشغلش): نحفظ البروفايل من غيرهم بدل ما العملية كلها تقع.
    const { login_password: _ignored, is_teacher: _ignored2, ...legacy } = profileFields;
    ({ data: profile, error: profileError } = await saveProfile(legacy));
  }
  if (profileError || !profile) {
    return json({ error: "profile-failed", message: `الحساب اتعمل بس ربط بيانات ${roleLabel} فشل، جرب تاني من الأدمن.` }, 500);
  }

  // 6) اشتراك اختياري في جروب مع حالة الدفع، من نفس الفورم.
  const groupId = role === "student" ? String(body.group_id ?? "") : "";
  if (groupId) {
    const { error: enrollError } = await admin.from("enrollments").upsert({
      student_id: profile.id,
      group_id: groupId,
      payment_status: body.payment_status === "full" ? "full" : "partial",
      amount_paid: Number(body.amount_paid) || 0,
      amount_total: Number(body.amount_total) || 0,
      show_payment: body.show_payment !== false,
    }, { onConflict: "student_id,group_id" });
    if (enrollError) {
      return json({
        ok: true, already_existed: alreadyExisted, profile_id: profile.id,
        message: "الحساب اتعمل ✅ بس تسجيل الاشتراك في الجروب فشل، سجله من قسم الاشتراكات.",
      });
    }
  }

  return json({
    ok: true,
    role,
    already_existed: alreadyExisted,
    profile_id: profile.id,
    message: alreadyExisted
      ? `الحساب كان موجود أصلًا، حدّثت باسورده وربطته بـ${roleLabel} ✅${finalRole === "admin" && wantsTeacher ? " وهو أدمن ومدرس في نفس الحساب." : ""}`
      : `اتعمل حساب ${roleLabel} ✅ ابعت له رابط البورتال والإيميل والباسورد.${finalRole === "admin" && wantsTeacher ? " الحساب أدمن ومدرس في نفس الوقت." : ""}`,
  });
});
