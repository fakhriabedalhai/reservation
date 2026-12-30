const SESSION_COOKIE = 'reservation_staff_session';
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

function encodeBase64Url(value: Uint8Array) {
  let binary = '';
  value.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function decodeBase64Url(value: string) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function importSessionKey(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function createStaffSession(secret: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS;
  const payload = encodeBase64Url(new TextEncoder().encode(JSON.stringify({ expiresAt })));
  const key = await importSessionKey(secret);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
  return `${payload}.${encodeBase64Url(signature)}`;
}

export async function isStaffSessionValid(request: Request) {
  const secret = process.env.STAFF_SESSION_SECRET;
  if (!secret || secret.length < 32) return false;

  const cookie = request.headers.get('cookie')?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  const token = cookie?.slice(SESSION_COOKIE.length + 1);
  if (!token) return false;

  const [payload, encodedSignature] = token.split('.');
  if (!payload || !encodedSignature) return false;

  try {
    const key = await importSessionKey(secret);
    const signatureIsValid = await crypto.subtle.verify(
      'HMAC',
      key,
      decodeBase64Url(encodedSignature),
      new TextEncoder().encode(payload)
    );
    if (!signatureIsValid) return false;

    const { expiresAt } = JSON.parse(new TextDecoder().decode(decodeBase64Url(payload))) as { expiresAt?: number };
    return typeof expiresAt === 'number' && expiresAt > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function staffSessionCookie(request: Request, token: string) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION_SECONDS}${secure}`;
}

export function clearStaffSessionCookie(request: Request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}
