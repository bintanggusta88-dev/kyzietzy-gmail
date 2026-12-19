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

    const encoded = encodeURIComponent(email);
    const calUrl = `https://google.com{encoded}/public/basic.ics`;
    const gxluUrl = `https://google.com{encoded}`;

    const [calRes, gxluRes] = await Promise.all([
      fetch(calUrl, { method: "HEAD" }).catch(() => null),
      fetch(gxluUrl, { method: "GET", redirect: "manual" }).catch(() => null),
    ]);

    const cookie = gxluRes?.headers?.get("set-cookie") || "";
    const calStatus = calRes?.status ?? 0;

    // Jika akun Google ada, Calendar mengembalikan 200 (publik) atau 403/401 (privat).
    // Jika akun Google TIDAK PERNAH DIBUAT, Calendar mengembalikan 404.
    const exists =
      cookie.includes("COMPASS=") || calStatus === 200 || calStatus === 401 || calStatus === 403;

    return res.status(200).json({
      exists,
      status: calStatus,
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
