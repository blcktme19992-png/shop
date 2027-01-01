export function safeNext(value: string | null | undefined, fallback = "/") {
  const raw = String(value || "").trim();
  if (!raw) return fallback;

  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\")) {
    return raw;
  }

  try {
    const url = new URL(raw);
    if (url.pathname.startsWith("/")) {
      return `${url.pathname}${url.search}`;
    }
  } catch {
    return fallback;
  }

  return fallback;
}

export function memberNext(value: string | null | undefined) {
  const next = safeNext(value, "/my-account");
  return next === "/" ? "/my-account" : next;
}
