import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "./db";

/**
 * Data Access Layer check for the admin area. Call it at the top of every admin
 * page and every admin Server Action: the session is re-validated against the
 * database, so deactivating an admin takes effect on their next request.
 */
export const requireAdmin = cache(async () => {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();
  if (!email) redirect("/admin/login");

  const admin = await prisma.adminUser.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, active: true, mustChangePassword: true, passwordHash: true },
  });
  if (!admin?.active) redirect("/admin/login?error=AccessDenied");
  const { passwordHash, ...rest } = admin;
  return { ...rest, hasPassword: passwordHash !== null };
});
