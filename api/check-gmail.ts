import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ exists: false, message: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const email = String(body.email || "").trim().toLowerCase();

    if (!email || !email.endsWith("@gmail.com")) {
      return res.status(200).json({
        exists: false,
        message: "Create Terlebih Dahulu baru Stor ke admin",
      });
    }

    // 1. Cek dulu di database apakah email ini sudah pernah disetor
    const { data: alreadySetor } = await supabase
      .from("gmail_submissions")
      .select("status")
      .eq("email", email)
      .maybeSingle();

    if (alreadySetor) {
      return res.status(200).json({
        exists: true,
        status: alreadySetor.status,
        message: `Email sudah disetor · Status: ${alreadySetor.status}`,
      });
    }

    // 2. Cek ke AbstractAPI apakah Gmail benar-benar aktif/sudah dibuat
    const apiKey = process.env.EMAIL_VERIFY_KEY;
    if (!apiKey) {
      return res.status(500).json({ exists: false, message: "Server API key belum diatur" });
    }

    const q = `api_key=${encodeURIComponent(apiKey)}&email=${encodeURIComponent(email)}`;
    const validRes = await fetch(`https://abstractapi.com{q}`);
    const validData = await validRes.json().catch(() => null);

    const isDeliverable =
      String(validData?.deliverability || "").toLowerCase() === "deliverable" ||
      validData?.is_smtp_valid?.value === true;

    if (!isDeliverable) {
      return res.status(200).json({
        exists: false,
        message: "Create Terlebih Dahulu baru Stor ke admin",
      });
    }

    // 3. Simpan ke database dengan status "Sedang dicek"
    const { error: insertError } = await supabase
      .from("gmail_submissions")
      .insert([{ email, status: "Sedang dicek" }]);

    if (insertError) {
      return res.status(500).json({
        exists: true,
        message: "Email aktif, tapi gagal menyimpan setoran ke database",
      });
    }

    return res.status(200).json({
      exists: true,
      status: "Sedang dicek",
      message: "Email aktif terdeteksi · Otomatis Sedang dicek admin",
    });
  } catch {
    return res.status(200).json({
      exists: false,
      message: "Create Terlebih Dahulu baru Stor ke admin",
    });
  }
}
