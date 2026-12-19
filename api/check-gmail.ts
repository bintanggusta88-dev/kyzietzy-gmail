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
        message: "Crate Terlebih Dahulu baru Stor ke admin",
      });
    }

    const apiKey = process.env.EMAIL_VERIFY_KEY;
    if (apiKey) {
      const subIntel = ["emailreputation", "abstractapi", "com"].join(".");
      const subValid = ["emailvalidation", "abstractapi", "com"].join(".");
      const q = `api_key=${encodeURIComponent(apiKey)}&email=${encodeURIComponent(email)}`;

      const [intelRes, validRes] = await Promise.all([
        fetch(`https://${subIntel}/v1/?${q}`).catch(() => null),
        fetch(`https://${subValid}/v1/?${q}`).catch(() => null),
      ]);

      const intelData = intelRes ? await intelRes.json().catch(() => null) : null;
      const validData = validRes ? await validRes.json().catch(() => null) : null;

      const intelStatus = String(
        intelData?.email_deliverability?.status || intelData?.deliverability || "",
      ).toLowerCase();
      const validStatus = String(validData?.deliverability || "").toLowerCase();

      const isDeliverable =
        intelStatus === "deliverable" ||
        validStatus === "deliverable" ||
        validData?.is_smtp_valid?.value === true;

      return res.status(200).json({
        exists: Boolean(isDeliverable),
        message: isDeliverable
          ? "Email aktif terdeteksi · Otomatis Sedang dicek admin"
          : "Crate Terlebih Dahulu baru Stor ke admin",
      });
    }

    return res.status(200).json({
      exists: false,
      message: "Crate Terlebih Dahulu baru Stor ke admin",
    });
  } catch {
    return res.status(200).json({
      exists: false,
      message: "Crate Terlebih Dahulu baru Stor ke admin",
    });
  }
}
