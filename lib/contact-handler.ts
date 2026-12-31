import { notificationSubject } from "@/lib/contact-guard";
import { verifyTurnstile } from "@/lib/turnstile";


import {
  contactLimits,
  isContactEmail,
  isContactInquiryType,
  type ContactFieldErrors,
} from "@/lib/contact";

const DEFAULT_CONTACT_TO_EMAIL = "info@united-studio.com";
const MINIMUM_COMPLETION_MS = 1500;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

const recentRequests = new Map<string, number[]>();

type ContactPayload = {
  teamName: string;
  contactName: string;
  email: string;
  location: string;
  role: string;
  performanceYear: string;
  audioDeadline: string;
  inquiryType: string;
  message: string;
  notes: string;
  website: string;
  elapsedMs?: unknown;
  startedAt: number;
  turnstileToken: string;
};

function stringValue(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parsePayload(value: unknown): ContactPayload | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const body = value as Record<string, unknown>;
  return {
    turnstileToken: stringValue(body.turnstileToken),
    teamName: stringValue(body.teamName),
    contactName: stringValue(body.contactName),
    email: stringValue(body.email),
    location: stringValue(body.location),
    role: stringValue(body.role),
    performanceYear: stringValue(body.performanceYear),
    audioDeadline: stringValue(body.audioDeadline),
    inquiryType: stringValue(body.inquiryType),
    message: stringValue(body.message),
    notes: stringValue(body.notes),
    website: stringValue(body.website),
    elapsedMs: body.elapsedMs,
    startedAt:
      typeof body.startedAt === "number" ? body.startedAt : Number.NaN,
  };
}

function validate(payload: ContactPayload): ContactFieldErrors {
  const errors: ContactFieldErrors = {};

  if (!payload.teamName) {
    errors.teamName = "チーム名を入力してください。";
  } else if (payload.teamName.length > contactLimits.teamName) {
    errors.teamName = `${contactLimits.teamName}文字以内で入力してください。`;
  }

  if (!payload.contactName) {
    errors.contactName = "ご担当者名を入力してください。";
  } else if (payload.contactName.length > contactLimits.contactName) {
    errors.contactName = `${contactLimits.contactName}文字以内で入力してください。`;
  }

  if (!payload.email) {
    errors.email = "メールアドレスを入力してください。";
  } else if (!isContactEmail(payload.email)) {
    errors.email = "メールアドレスの形式を確認してください。";
  }

  if (!payload.performanceYear) {
    errors.performanceYear = "演舞予定年度を入力してください。";
  } else if (
    payload.performanceYear.length > contactLimits.performanceYear
  ) {
    errors.performanceYear = `${contactLimits.performanceYear}文字以内で入力してください。`;
  }

  if (!payload.audioDeadline) {
    errors.audioDeadline = "音源が必要な時期を入力してください。";
  } else if (payload.audioDeadline.length > contactLimits.audioDeadline) {
    errors.audioDeadline = `${contactLimits.audioDeadline}文字以内で入力してください。`;
  }

  if (!isContactInquiryType(payload.inquiryType)) {
    errors.inquiryType = "ご相談内容を選択してください。";
  }

  if (!payload.message) {
    errors.message = "ご相談内容を入力してください。";
  } else if (payload.message.length < contactLimits.messageMinimum) {
    errors.message = `ご相談内容を${contactLimits.messageMinimum}文字以上で入力してください。`;
  } else if (payload.message.length > contactLimits.message) {
    errors.message = `${contactLimits.message}文字以内で入力してください。`;
  }

  if (payload.location.length > contactLimits.location) {
    errors.location = `${contactLimits.location}文字以内で入力してください。`;
  }

  if (payload.role.length > contactLimits.role) {
    errors.role = `${contactLimits.role}文字以内で入力してください。`;
  }

  if (payload.notes.length > contactLimits.notes) {
    errors.notes = `${contactLimits.notes}文字以内で入力してください。`;
  }

  return errors;
}

function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function isRateLimited(address: string, now: number): boolean {
  const active = (recentRequests.get(address) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS,
  );

  if (active.length >= RATE_LIMIT_MAX_REQUESTS) {
    recentRequests.set(address, active);
    return true;
  }

  active.push(now);
  recentRequests.set(address, active);
  return false;
}

function optionalValue(value: string): string {
  return value || "未入力";
}

function formatEmailBody(
  payload: ContactPayload,
  sentAt: Date,
  sourceUrl: string,
): string {
  const timestamp = new Intl.DateTimeFormat("ja-JP", {
    dateStyle: "long",
    timeStyle: "medium",
    timeZone: "Asia/Tokyo",
  }).format(sentAt);

  return [
    "よさこい楽曲制作サイトからお問い合わせが届きました。",
    "",
    `チーム名：${payload.teamName}`,
    `ご担当者名：${payload.contactName}`,
    `メールアドレス：${payload.email}`,
    `所在地：${optionalValue(payload.location)}`,
    `お役目：${optionalValue(payload.role)}`,
    `演舞予定年度：${payload.performanceYear}`,
    `音源が必要な時期：${payload.audioDeadline}`,
    `ご相談内容：${payload.inquiryType}`,
    "",
    "ご相談内容の詳細：",
    payload.message,
    "",
    "メモ：",
    optionalValue(payload.notes),
    "",
    `送信日時：${timestamp}`,
    `送信元ページ：${sourceUrl}`,
  ].join("\n");
}

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function contact(request: Request, env: Record<string,string|undefined>,
  send: typeof fetch = fetch, limited?: () => Promise<boolean>) {
  const requestUrl = new URL(request.url);
  const requestOrigin = request.headers.get("origin");

  if (requestOrigin && requestOrigin !== requestUrl.origin) {
    return json({ ok: false }, 403);
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json({ ok: false }, 415);
  }

  let payload: ContactPayload | null = null;
  try {
    payload = parsePayload(await request.json());
  } catch {
    return json({ ok: false }, 400);
  }

  if (!payload) return json({ ok: false }, 400);

  const now = Date.now();
  // Older open forms only report the start time.
  const elapsed = payload.elapsedMs === undefined ? now - payload.startedAt : payload.elapsedMs;
  if (
    payload.website ||
    !Number.isFinite(payload.startedAt) ||
    payload.startedAt <= 0 ||
    typeof elapsed !== "number" ||
    !Number.isFinite(elapsed) ||
    elapsed < MINIMUM_COMPLETION_MS
  ) {
    return json({ ok: false }, 400);
  }

  const fieldErrors = validate(payload);
  if (Object.keys(fieldErrors).length > 0) {
    return json({ ok: false, fieldErrors }, 422);
  }

  if (limited ? await limited() : isRateLimited(clientAddress(request), now)) {
    return json({ ok: false }, 429);
  }

  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) return json({ ok: false, code: "verification_unavailable" }, 503);
  const hosts = (env.TURNSTILE_ALLOWED_HOSTNAMES || "yosakoi.united-studio.com").split(",").map((host) => host.trim()).filter(Boolean);
  const verification = await verifyTurnstile(payload.turnstileToken, secret, hosts, send);
  if (verification !== "valid") return json({ ok: false, code: verification === "unavailable" ? "verification_unavailable" : "verification_failed" }, verification === "unavailable" ? 503 : 403);

  const apiKey = env.RESEND_API_KEY;
  const from = env.CONTACT_FROM_EMAIL;
  const to = env.CONTACT_TO_EMAIL || DEFAULT_CONTACT_TO_EMAIL;

  if (!apiKey || !from) {
    console.error("[contact] Email configuration is incomplete.", {
      hasApiKey: Boolean(apiKey),
      hasFromAddress: Boolean(from),
    });
    return json({ ok: false }, 503);
  }

  const text = formatEmailBody(payload, new Date(now), `${requestUrl.origin}/contact`);
  const subject = await notificationSubject({
    site: "yosakoi", email: payload.email,
    content: [payload.teamName, payload.message, payload.notes].join("\n"),
      subject: "【United Studio お問い合わせ】",
    text,
  }, undefined, env.CONTACT_GUARD_MODE ?? "notify");
  if (subject === null) return json({ ok: false }, 503);

  let response: Response;
  try {
    response = await send("https://api.resend.com/emails", {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: payload.email,
        subject,
        text,
      }),
    });
  } catch {
    console.error("[contact] Resend request failed before receiving a response.");
    return json({ ok: false }, 502);
  }

  const receipt = response.ok ? await response.json().catch(() => null) : null;
  if (typeof receipt?.id !== "string" || !receipt.id.trim()) {
    console.error("[contact] Resend acceptance not confirmed.", {
      status: response.status,
    });
    return json({ ok: false }, 502);
  }

  return json({ ok: true });
}
