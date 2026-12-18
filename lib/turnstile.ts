/** Server-only verification. A missing/failed challenge must never send mail. */
export async function verifyTurnstile(
  token: string,
  secret: string,
  allowedHostnames: string[],
  request: typeof fetch = fetch,
): Promise<"valid" | "invalid" | "unavailable"> {
  if (!token || token.length > 2048) return "invalid";
  try {
    const response = await request("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
      redirect: "manual",
    });
    if (!response.ok) return "unavailable";
    const result = await response.json();
    return result?.success === true && result.action === "contact" && allowedHostnames.includes(result.hostname)
      ? "valid" : "invalid";
  } catch {
    return "unavailable";
  }
}
