import { supabaseRequest } from '@/lib/server/supabase';

function messageField(value: unknown, fallback: string, maxLength: number) {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLength) || fallback;
}

export async function POST(request: Request) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !from) {
    return Response.json({ error: 'Twilio credentials are not configured.' }, { status: 503 });
  }

  let body: {
    providerId?: unknown;
    name?: unknown;
    area?: unknown;
    date?: unknown;
    time?: unknown;
    service?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (typeof body.providerId !== 'string') {
    return Response.json({ error: 'Invalid staff member.' }, { status: 400 });
  }

  if (typeof body.date !== 'string' || typeof body.time !== 'string' || typeof body.service !== 'string') {
    return Response.json({ error: 'Missing appointment details.' }, { status: 400 });
  }

  const name = messageField(body.name, 'الزبون', 80);
  const area = messageField(body.area, 'غير محددة', 80);
  const date = messageField(body.date, '', 40);
  const time = messageField(body.time, '', 20);
  const service = messageField(body.service, '', 80);
  if (!date || !time || !service) {
    return Response.json({ error: 'Missing appointment details.' }, { status: 400 });
  }

  const settingsResponse = await supabaseRequest('site_settings?select=settings&id=eq.1');
  if (!settingsResponse) {
    return Response.json({ error: 'Site database is not configured.' }, { status: 503 });
  }
  if (!settingsResponse.ok) {
    return Response.json({ error: 'Could not load staff contacts.' }, { status: 502 });
  }
  const rows = await settingsResponse.json() as { settings: { providers?: { id: string; name: string; phone: string }[] } }[];
  const provider = rows[0]?.settings.providers?.find((item) => item.id === body.providerId);
  if (!provider?.phone || !/^[+()\d\s-]{6,24}$/.test(provider.phone)) {
    return Response.json({ error: 'Staff contact is not configured.' }, { status: 400 });
  }
  const phoneDigits = provider.phone.replace(/\D/g, '');
  if (phoneDigits.length < 8) {
    return Response.json({ error: 'Staff contact is not configured.' }, { status: 400 });
  }
  const to = phoneDigits.startsWith('05')
    ? `+972${phoneDigits.slice(1)}`
    : phoneDigits.startsWith('972')
      ? `+${phoneDigits}`
      : `+${phoneDigits}`;
  const providerName = messageField(provider.name, 'العامل', 80);

  const message =
    `موعد جديد لدى ${providerName} للزبون ${name}\nالمنطقة: ${area}\nالتاريخ: ${date}، الساعة: ${time}\nالخدمة: ${service}\n` +
    `תור חדש אצל ${providerName} ללקוח ${name}\nאזור: ${area}\nתאריך: ${date}, שעה: ${time}\nשירות: ${service}`;

  const form = new URLSearchParams({
    To: to,
    From: from,
    Body: message,
  });

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${accountSid}:${authToken}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    }
  );

  if (!response.ok) {
    return Response.json({ error: 'Twilio rejected the staff notification.' }, { status: 502 });
  }

  const result = await response.json();
  return Response.json({ sid: result.sid });
}
