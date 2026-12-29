import { createAdminClient } from "./supabase-admin";

type MailInput = {
  siteId?: string | null;
  orderId?: string | null;
  to: string;
  subject: string;
  body: string;
  kind: string;
};

export async function queueEmail(input: MailInput) {
  const to = input.to.trim().toLowerCase();
  if (!to) return { status: "skipped" as const };

  const admin = createAdminClient();
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim();

  const record = {
    site_id: input.siteId || null,
    order_id: input.orderId || null,
    to_email: to,
    subject: input.subject,
    body: input.body,
    kind: input.kind,
  };

  if (!apiKey || !from) {
    try {
      await admin.from("email_outbox").insert({ ...record, status: "queued" });
    } catch {
      // Email API is connected later; checkout still succeeds if outbox is unavailable.
    }
    return { status: "queued" as const };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: input.subject,
        text: input.body,
      }),
    });
    const ok = res.ok;
    try {
      await admin.from("email_outbox").insert({
        ...record,
        status: ok ? "sent" : "failed",
        error: ok ? null : await res.text(),
        sent_at: ok ? new Date().toISOString() : null,
      });
    } catch {
      // Keep payment flow independent from outbox writes.
    }
    return { status: ok ? ("sent" as const) : ("failed" as const) };
  } catch (error) {
    try {
      await admin.from("email_outbox").insert({
        ...record,
        status: "failed",
        error: error instanceof Error ? error.message : "send failed",
      });
    } catch {
      // Keep payment flow independent from outbox writes.
    }
    return { status: "failed" as const };
  }
}
