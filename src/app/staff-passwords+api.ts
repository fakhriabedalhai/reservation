import { isStaffSessionValid } from '@/lib/server/staff-session';

export async function GET(request: Request) {
  if (!await isStaffSessionValid(request)) {
    return Response.json({ error: 'Staff sign-in required.' }, { status: 401 });
  }

  const arabic = process.env.STAFF_PASSWORD_AR;
  const hebrew = process.env.STAFF_PASSWORD_HE;
  if (!arabic && !hebrew) {
    return Response.json({ error: 'No localized staff password is configured.' }, { status: 503 });
  }

  return Response.json({
    ...(arabic ? { arabic } : {}),
    ...(hebrew ? { hebrew } : {}),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
