export function isOfficialAdmin(email: string | null | undefined) {
  const officialEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(officialEmail && email?.trim().toLowerCase() === officialEmail);
}
