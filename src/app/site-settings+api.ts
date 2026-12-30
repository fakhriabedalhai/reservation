import { isStaffSessionValid } from '@/lib/server/staff-session';
import { supabaseRequest } from '@/lib/server/supabase';

type SettingsPayload = {
  providers: { id: string; name: string; phone: string }[];
  services: {
    name: Record<'he' | 'en' | 'ar', string>;
    duration: Record<'he' | 'en' | 'ar', string>;
  }[];
  siteName: Record<'he' | 'en' | 'ar', string>;
  homeContent: Record<'he' | 'en' | 'ar', { title: string; caption: string }>;
  location: Record<'he' | 'en' | 'ar', string>;
  hours: {
    openingTime: string;
    closingTime: string;
    weekendBlockStart: string;
    weekendBlockEnd: string;
  };
};

function isLocalizedStrings(value: unknown): value is Record<'he' | 'en' | 'ar', string> {
  if (!value || typeof value !== 'object') return false;
  const localized = value as Record<string, unknown>;
  return ['he', 'en', 'ar'].every((language) =>
    typeof localized[language] === 'string' && localized[language].length <= 120
  );
}

function validateSettings(value: unknown): value is SettingsPayload {
  if (!value || typeof value !== 'object') return false;
  const settings = value as Record<string, unknown>;
  if (!Array.isArray(settings.providers) || settings.providers.length === 0 || settings.providers.length > 20) return false;
  const providerIds = new Set<string>();
  if (!settings.providers.every((provider) => {
    if (!provider || typeof provider !== 'object') return false;
    const item = provider as Record<string, unknown>;
    if (typeof item.id !== 'string' || !/^[\w-]{1,60}$/.test(item.id) || providerIds.has(item.id)) return false;
    providerIds.add(item.id);
    return typeof item.name === 'string' && item.name.length > 0 && item.name.length <= 120 &&
      typeof item.phone === 'string' && /^[+()\d\s-]{6,24}$/.test(item.phone) && item.phone.replace(/\D/g, '').length >= 8;
  })) return false;
  if (!Array.isArray(settings.services) || settings.services.length === 0 || settings.services.length > 20) return false;
  if (!settings.services.every((service) => {
    if (!service || typeof service !== 'object') return false;
    const item = service as Record<string, unknown>;
    return isLocalizedStrings(item.name) && isLocalizedStrings(item.duration) &&
      [...Object.values(item.name as Record<string, string>), ...Object.values(item.duration as Record<string, string>)]
        .every((text) => text.trim().length > 0);
  })) return false;
  if (!settings.homeContent || typeof settings.homeContent !== 'object') return false;
  const homeContent = settings.homeContent as Record<string, unknown>;
  if (!['he', 'en', 'ar'].every((language) => {
    const item = homeContent[language];
    if (!item || typeof item !== 'object') return false;
    const content = item as Record<string, unknown>;
    return typeof content.title === 'string' && content.title.length > 0 && content.title.length <= 120 &&
      typeof content.caption === 'string' && content.caption.length <= 240;
  })) return false;
  if (!isLocalizedStrings(settings.siteName) || !isLocalizedStrings(settings.location)) return false;
  if (!settings.hours || typeof settings.hours !== 'object') return false;
  const hours = settings.hours as Record<string, unknown>;
  const times = ['openingTime', 'closingTime', 'weekendBlockStart', 'weekendBlockEnd'];
  if (!times.every((key) => typeof hours[key] === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(hours[key] as string))) return false;
  return (hours.openingTime as string) < (hours.closingTime as string) &&
    hours.weekendBlockStart === '11:00' && hours.weekendBlockEnd === '16:00';
}

export async function GET(request: Request) {
  const response = await supabaseRequest('site_settings?select=settings&id=eq.1');
  if (!response) {
    return Response.json({ error: 'Site database is not configured.' }, { status: 503 });
  }
  if (!response.ok) {
    return Response.json({ error: 'Could not load site settings.' }, { status: 502 });
  }

  const rows = await response.json() as { settings: SettingsPayload }[];
  const settings = rows[0]?.settings;
  if (!settings) {
    return Response.json({ error: 'Site settings are missing. Run the database migration.' }, { status: 503 });
  }

  if (await isStaffSessionValid(request)) {
    return Response.json({ settings }, { headers: { 'Cache-Control': 'no-store' } });
  }

  return Response.json({
    settings: {
      ...settings,
      providers: settings.providers.map(({ id, name }) => ({ id, name })),
    },
  }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(request: Request) {
  if (!await isStaffSessionValid(request)) {
    return Response.json({ error: 'Staff sign-in required.' }, { status: 401 });
  }

  let body: { settings?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!validateSettings(body.settings)) {
    return Response.json({ error: 'Invalid site settings.' }, { status: 400 });
  }

  const response = await supabaseRequest('site_settings?on_conflict=id', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify({ id: 1, settings: body.settings, updated_at: new Date().toISOString() }),
  });
  if (!response) {
    return Response.json({ error: 'Site database is not configured.' }, { status: 503 });
  }
  if (!response.ok) {
    return Response.json({ error: 'Could not save site settings.' }, { status: 502 });
  }

  return Response.json({ saved: true }, { headers: { 'Cache-Control': 'no-store' } });
}
