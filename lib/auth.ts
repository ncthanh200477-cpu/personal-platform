export function isOfficialAdmin(email: string | null | undefined) {
  const officialEmail = (
    process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim() || 'ncthanh200477@gmail.com'
  ).toLowerCase();
  return email?.trim().toLowerCase() === officialEmail;
}
