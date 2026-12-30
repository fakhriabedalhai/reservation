import { createStaffSession, staffSessionCookie } from '@/lib/server/staff-session';

export async function POST(request: Request) {
  const arabicPassword = process.env.STAFF_PASSWORD_AR;
  const hebrewPassword = process.env.STAFF_PASSWORD_HE;
  const acceptedPasswords = [arabicPassword, hebrewPassword].filter((password): password is string => Boolean(password));
  const legacyPassword = process.env.STAFF_PASSWORD;
  const sessionSecret = process.env.STAFF_SESSION_SECRET;

  if ((!acceptedPasswords.length && !legacyPassword) || !sessionSecret || sessionSecret.length < 32) {
    return Response.json(
      { error: 'Staff login or secure sessions are not configured.' },
      { status: 503 }
    );
  }

  let body: { password?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const isValidPassword = typeof body.password === 'string' && (
    acceptedPasswords.length
      ? acceptedPasswords.includes(body.password)
      : body.password === legacyPassword
  );
  if (!isValidPassword) {
    return Response.json({ error: 'Invalid password.' }, { status: 401 });
  }

  const token = await createStaffSession(sessionSecret);
  return Response.json(
    { authenticated: true },
    { headers: { 'Set-Cookie': staffSessionCookie(request, token) } }
  );
}
