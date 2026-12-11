import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { clientIp, isLoginBlocked, recordLoginAttempt } from "@/lib/login-throttle";

/** Shown on /admin/login as ?error=CredentialsSignin&code=rate_limited */
class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}

/** Google sign-in turns on once AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET are set. */
export const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Admins only: there is no sign-up. An email must exist in AdminUser to get in.
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/admin/login", error: "/admin/login" },
  trustHost: true,
  providers: [
    Credentials({
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(credentials, request) {
        const email = String(credentials?.email ?? "").trim().toLowerCase().slice(0, 200);
        const password = String(credentials?.password ?? "");
        if (!email || !password) return null;

        const ip = clientIp(request);
        if (await isLoginBlocked(email, ip)) throw new TooManyAttempts();

        const admin = await prisma.adminUser.findUnique({ where: { email } });
        // Compare against a dummy hash when the user is missing so timing doesn't leak which emails exist.
        const ok = await bcrypt.compare(
          password,
          admin?.passwordHash ?? "$2b$12$2c0CISAt.0IvU6Tul9eFTu2m1duNKL7pjUevTN8EJZK46paDrhF.a",
        );
        const success = Boolean(admin?.active && admin.passwordHash && ok);
        await recordLoginAttempt(email, ip, success);
        if (!success || !admin) return null;

        await prisma.adminUser.update({
          where: { id: admin.id },
          data: { lastLoginAt: new Date() },
        });
        return { id: admin.id, email: admin.email, name: admin.name };
      },
    }),
    ...(googleEnabled ? [Google] : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      const email = profile?.email?.toLowerCase();
      if (!email || profile?.email_verified !== true) return false;
      const admin = await prisma.adminUser.findUnique({ where: { email } });
      if (!admin?.active) return false; // not an admin → AccessDenied on /admin/login
      await prisma.adminUser.update({
        where: { id: admin.id },
        data: { lastLoginAt: new Date(), name: admin.name ?? profile.name ?? null },
      });
      return true;
    },
  },
});
