export const config = {
  runtime: "edge",
};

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

    const username = email.replace(/@gmail\.com$/i, "");
    const checkUrl = `https://google.com{encodeURIComponent(email)}`;
    const res = await fetch(checkUrl, {
      method: "GET",
      redirect: "manual",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      },
    });

    const setCookie = res.headers.get("set-cookie") ?? "";
    const exists = username.length >= 6 && setCookie.includes("COMPASS=");

    return new Response(
      JSON.stringify({
        exists,
        message: exists
          ? "Akun terdaftar, otomatis sedang dicek admin"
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
