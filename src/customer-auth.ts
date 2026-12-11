import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { googleEnabled } from "@/auth";
import { prisma } from "@/lib/db";
import { consumeCustomerToken, normalizeIdentifier } from "@/lib/customers";
import { clientIp, isLoginBlocked, recordLoginAttempt } from "@/lib/login-throttle";

// Customer sign-in. A separate Auth.js instance from the admin one (src/auth.ts):
// its own URL (/api/customer-auth) and its own cookies, so a customer session
// can never be used to open /admin.

class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}
class LinkInvalid extends CredentialsSignin {
  code = "link_invalid";
}

const secure =
  process.env.NODE_ENV === "production" &&
  (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");

function cookie(name: string, host = false) {
  return {
    name: `${secure ? (host ? "__Host-" : "__Secure-") : ""}tedose-customer.${name}`,
    options: { httpOnly: true, sameSite: "lax" as const, path: "/", secure },
  };
}

// Dummy hash so a missing account takes as long to check as a real one.
const DUMMY_HASH = "$2b$12$2c0CISAt.0IvU6Tul9eFTu2m1duNKL7pjUevTN8EJZK46paDrhF.a";

export const {
  handlers: customerHandlers,
  auth: customerAuth,
  signIn: customerSignIn,
  signOut: customerSignOut,
} = NextAuth({
  basePath: "/api/customer-auth",
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/account/login", error: "/account/login" },
  trustHost: true,
  cookies: {
    sessionToken: cookie("session-token"),
    callbackUrl: cookie("callback-url"),
    csrfToken: cookie("csrf-token", true),
    pkceCodeVerifier: cookie("pkce.code_verifier"),
    state: cookie("state"),
    nonce: cookie("nonce"),
    webauthnChallenge: cookie("challenge"),
  },
  providers: [
    // Phone number or email + the customer's own password
    Credentials({
      id: "password",
      credentials: { identifier: {}, password: { type: "password" } },
      async authorize(credentials, request) {
        const id = normalizeIdentifier(String(credentials?.identifier ?? ""));
        const password = String(credentials?.password ?? "");
        if (!id || !password) return null;

        const key = `customer:${id.value}`;
        const ip = clientIp(request);
        if (await isLoginBlocked(key, ip)) throw new TooManyAttempts();

        const customer = await prisma.customer.findUnique({
          where: id.kind === "email" ? { email: id.value } : { phone: id.value },
        });
        const ok = await bcrypt.compare(password, customer?.passwordHash ?? DUMMY_HASH);
        const success = Boolean(customer?.passwordHash && ok);
        await recordLoginAttempt(key, ip, success);
        if (!success || !customer) return null;

        await prisma.customer.update({ where: { id: customer.id }, data: { lastLoginAt: new Date() } });
        return { id: customer.id, name: customer.name, email: customer.email };
      },
    }),
    // One-time sign-in link sent by email (see requestSignInLink)
    Credentials({
      id: "email-link",
      credentials: { token: {} },
      async authorize(credentials) {
        const customer = await consumeCustomerToken(String(credentials?.token ?? ""), "LOGIN");
        if (!customer) throw new LinkInvalid();
        return { id: customer.id, name: customer.name, email: customer.email };
      },
    }),
    ...(googleEnabled ? [Google] : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      return Boolean(profile?.email && profile.email_verified === true);
    },
    async jwt({ token, account, profile }) {
      if (account?.provider === "google" && profile?.email) {
        // Find or create the customer for this Google account. Google has verified the email.
        const email = profile.email.toLowerCase();
        const customer = await prisma.customer.upsert({
          where: { email },
          update: { emailVerified: new Date(), lastLoginAt: new Date() },
          create: { email, name: profile.name ?? null, emailVerified: new Date(), lastLoginAt: new Date() },
        });
        token.sub = customer.id;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
