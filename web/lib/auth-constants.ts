export const ADMIN_USER_EMAIL = "admin@seongjang.local";

export function isAdminUser(u: { email: string | null; isAdmin: boolean }) {
  return u.email === ADMIN_USER_EMAIL || u.isAdmin;
}
