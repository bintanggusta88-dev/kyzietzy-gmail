export const config = {
  runtime: "edge",
};

async function checkViaGxlu(email: string): Promise<boolean | null> {
  try {
    const url = "https://google.com" + encodeURIComponent(email);
    const res = await fetch(url, {
      method: "GET",
      redirect: "manual",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
      },
    });
    const setCookie = res.headers.get("set-cookie") ?? "";
    if (setCookie.includes("COMPASS=")) return true;
    if (res.status === 204 || res.status === 200) return false;
    return null;
  } catch {
    return null;
  }
}

async function checkViaAccountLookup(email: string): Promise<boolean | null> {
  try {
    const res = await fetch("https://google.com", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
      },
      body: JSON.stringify({
        input01: {
          Input: "GmailAddress",
          GmailAddress: email.replace(/@gmail\.com$/i, ""),
          FirstName: "",
          LastName: "",
        },
        Locale: "en",
      }),
    });
    const text = await res.text();
    if (
      text.includes("Someone already has that username") ||
      text.includes("That username is taken") ||
      text.includes("already taken") ||
      text.includes('"Valid":"false"') ||
      text.includes('"Valid": "false"')
    ) {
      return true;
    }
    if (text.includes('"Valid":"true"') || text.includes('"Valid": "true"')) {
      return false;
    }
    return null;
  } catch {
    return null;
  }
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ exists: false, message: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const body = (await req.json()) as { email?: string };
    const email = (body.email ?? "").trim().toLowerCase();

    if (!email || !email.endsWith("@gmail.com")) {
      return new Response(
        JSON.stringify({
          exists: false,
          message: "Crate Terlebih Dahulu baru Stor ke admin",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    const [gxluResult, lookupResult] = await Promise.all([
      checkViaGxlu(email),
      checkViaAccountLookup(email),
    ]);

    const exists = gxluResult === true || lookupResult === true;

    return new Response(
      JSON.stringify({
        exists,
        message: exists
          ? "Akun Gmail terdeteksi sudah dibuat · Otomatis Sedang dicek admin"
          : "Crate Terlebih Dahulu baru Stor ke admin",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch {
    return new Response(
      JSON.stringify({
        exists: false,
        message: "Crate Terlebih Dahulu baru Stor ke admin",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  }
}
