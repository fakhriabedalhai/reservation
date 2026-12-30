import { clearStaffSessionCookie } from '@/lib/server/staff-session';

export async function POST(request: Request) {
  return Response.json(
    { authenticated: false },
    { headers: { 'Set-Cookie': clearStaffSessionCookie(request) } }
  );
}
