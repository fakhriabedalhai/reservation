create table if not exists public.site_settings (
  id smallint primary key check (id = 1),
  settings jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant all on public.site_settings to service_role;

insert into public.site_settings (id, settings)
values (
  1,
  '{
    "providers": [
      {"id":"staff-1","name":"תאמר עבד אלחי","phone":"050-6863600"},
      {"id":"staff-2","name":"איהאב חאסקיה","phone":"050-5965242"},
      {"id":"staff-3","name":"נור אבו ראדי","phone":"052-6031972"},
      {"id":"staff-4","name":"מוהנד חאסקיה","phone":"052-3080365"}
    ],
    "services": [
      {
        "name":{"he":"ייעוץ חשבונאי","en":"Accounting consultation","ar":"استشارة محاسبية"},
        "duration":{"he":"30 דקות","en":"30 minutes","ar":"30 دقيقة"}
      },
      {
        "name":{"he":"הכנת דוחות","en":"Report preparation","ar":"إعداد التقارير"},
        "duration":{"he":"שעה","en":"1 hour","ar":"ساعة واحدة"}
      },
      {
        "name":{"he":"פגישת מעקב חשבונאית","en":"Accounting follow-up","ar":"متابعة محاسبية"},
        "duration":{"he":"45 דקות","en":"45 minutes","ar":"45 دقيقة"}
      }
    ],
    "siteName":{"he":"משרד חשבונאות","en":"Accounting Office","ar":"مكتب محاسبة"},
    "homeContent": {
      "he":{"title":"קביעת תור בקלות","caption":"בחרו שירות, זמן והשלימו את הפרטים"},
      "en":{"title":"Book an appointment","caption":"Choose a service, time, and enter your details"},
      "ar":{"title":"احجز موعدك بسهولة","caption":"اختر الخدمة والوقت وأكمل بياناتك"}
    },
    "location":{"he":"טירה","en":"Tira","ar":"الطيرة"},
    "hours":{
      "openingTime":"08:30",
      "closingTime":"17:00",
      "weekendBlockStart":"11:00",
      "weekendBlockEnd":"16:00"
    }
  }'::jsonb
)
on conflict (id) do nothing;
