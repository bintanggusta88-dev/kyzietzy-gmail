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

    const hostMail = ["mail", "google", "com"].join(".");
    const hostAcc = ["accounts", "google", "com"].join(".");
    const username = email.replace(/@gmail\.com$/i, "");

    const [gxluRes, lookupRes] = await Promise.all([
      fetch(`https://${hostMail}/mail/gxlu?email=${encodeURIComponent(email)}`, {
        method: "GET",
        redirect: "manual",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        },
      }).catch(() => null),
      fetch(`https://${hostAcc}/InputValidator?resource=SignUp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        },
        body: JSON.stringify({
          input01: {
            Input: "GmailAddress",
            GmailAddress: username,
            FirstName: "",
            LastName: "",
          },
          Locale: "en",
        }),
      }).catch(() => null),
    ]);

    const cookie = gxluRes?.headers?.get("set-cookie") || "";
    const lookupText = lookupRes ? await lookupRes.text().catch(() => "") : "";

    const existsByGxlu = cookie.includes("COMPASS=");
    const existsByLookup =
      lookupText.includes("Someone already has that username") ||
      lookupText.includes("That username is taken") ||
      lookupText.includes("already taken") ||
      lookupText.includes('"Valid":"false"') ||
      lookupText.includes('"Valid": "false"');

    const exists = existsByGxlu || existsByLookup;

    return res.status(200).json({
      exists,
      message: exists
        ? "Akun Gmail terdeteksi sudah dibuat · Otomatis Sedang dicek admin"
        : "Crate Terlebih Dahulu baru Stor ke admin",
    });
  } catch {
    return res.status(200).json({
      exists: false,
      message: "Crate Terlebih Dahulu baru Stor ke admin",
    });
  }
}
