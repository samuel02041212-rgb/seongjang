export function safeCallbackUrl(
  raw: string | null | undefined,
  fallback = "/home",
): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}
