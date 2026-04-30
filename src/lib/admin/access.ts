const ADMIN_EMAIL = "angelroldan497@gmail.com";

export function isAdminEmail(email?: string | null): boolean {
  return (email ?? "").trim().toLowerCase() === ADMIN_EMAIL;
}

export function getAdminEmail(): string {
  return ADMIN_EMAIL;
}
