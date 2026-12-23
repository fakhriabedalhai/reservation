export async function POST(request: Request) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !from) {
    return Response.json(
      { error: 'Twilio credentials are not configured.' },
      { status: 503 }
    );
  }

  let body: {
    to?: string;
    name?: string;
    date?: string;
    time?: string;
    service?: string;
  };

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.to || !body.date || !body.time || !body.service) {
    return Response.json({ error: 'Missing SMS fields.' }, { status: 400 });
  }

  const digits = body.to.replace(/\D/g, '');
  if (!digits) {
    return Response.json({ error: 'Invalid phone number.' }, { status: 400 });
  }

  let to = `+${digits}`;
  if (digits.startsWith('05')) {
    to = `+972${digits.slice(1)}`;
  } else if (digits.startsWith('972')) {
    to = `+${digits}`;
  }

  const registeredNumbers = new Set([
    '+972506863600',
    '+972526031972',
    '+972505965242',
    '+972523080365',
  ]);

  if (!registeredNumbers.has(to)) {
    return Response.json(
      { error: 'The phone number is not registered in the site.' },
      { status: 403 }
    );
  }

  const message =
    `تم تأكيد الموعد لحضرتك باسم ${body.name || 'العميل'}.\n` +
    `التاريخ: ${body.date}، الساعة: ${body.time}\n` +
    `الخدمة: ${body.service}\n\n` +
    `ההזמנה אושרה לשם ${body.name || 'לקוח'}.\n` +
    `תאריך: ${body.date}، שעה: ${body.time}\n` +
    `שירות: ${body.service}`;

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
    const details = await response.text();
    return Response.json(
      { error: 'Twilio rejected the SMS request.', details },
      { status: 502 }
    );
  }

  const result = await response.json();
  return Response.json({ sid: result.sid });
}
