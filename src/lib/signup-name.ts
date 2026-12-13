export function signupName(raw: unknown) {
  if (typeof raw !== "string") return "";
  const name = raw.normalize("NFC").trim().replace(/\s+/gu, " ");
  return name.length <= 60 && /\p{L}/u.test(name) && !/[\p{Cc}\p{Cf}<>]/u.test(name) ? name : "";
}
