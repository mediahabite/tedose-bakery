import "server-only";
import { prisma } from "./db";

// Limits password guessing on /admin/login. Every attempt is recorded in the
// LoginAttempt table; too many recent failures block further tries, even with
// the right password, until the window has passed.

const WINDOW_MS = 15 * 60 * 1000;
/** Failed attempts allowed per email within the window. */
export const MAX_FAILS_PER_EMAIL = 5;
/** Failed attempts allowed per IP address (any email) within the window. */
const MAX_FAILS_PER_IP = 20;

export const LOCKOUT_MINUTES = WINDOW_MS / 60_000;

export function clientIp(request?: Request) {
  const h = request?.headers;
  return (
    h?.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h?.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

/** True when this email or IP has had too many failed attempts recently. */
export async function isLoginBlocked(email: string, ip: string) {
  const since = new Date(Date.now() - WINDOW_MS);
  const [byEmail, byIp] = await Promise.all([
    prisma.loginAttempt.count({ where: { email, success: false, createdAt: { gte: since } } }),
    ip === "unknown"
      ? Promise.resolve(0)
      : prisma.loginAttempt.count({ where: { ip, success: false, createdAt: { gte: since } } }),
  ]);
  return byEmail >= MAX_FAILS_PER_EMAIL || byIp >= MAX_FAILS_PER_IP;
}

export async function recordLoginAttempt(email: string, ip: string, success: boolean) {
  if (success) {
    // A successful sign-in clears this account's failure count.
    await prisma.loginAttempt.deleteMany({ where: { email, success: false } });
  }
  await prisma.loginAttempt.create({ data: { email, ip, success } });
  // Keep the table small: drop records older than a day.
  if (Math.random() < 0.05) {
    await prisma.loginAttempt.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    });
  }
}
