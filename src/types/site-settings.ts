import { Language } from '@/constants/i18n';

export type StaffMember = {
  id: string;
  name: string;
  phone?: string;
};

export type BookingService = {
  name: Record<Language, string>;
  duration: Record<Language, string>;
};

export type SiteSettings = {
  providers: StaffMember[];
  services: BookingService[];
  siteName: Record<Language, string>;
  homeContent: Record<Language, { title: string; caption: string }>;
  location: Record<Language, string>;
  hours: {
    openingTime: string;
    closingTime: string;
    weekendBlockStart: string;
    weekendBlockEnd: string;
  };
};

export const defaultSiteSettings: SiteSettings = {
  providers: [
    { id: 'staff-1', name: 'תאמר עבד אלחי' },
    { id: 'staff-2', name: 'איהאב חאסקיה' },
    { id: 'staff-3', name: 'נור אבו ראדי' },
    { id: 'staff-4', name: 'מוהנד חאסקיה' },
  ],
  services: [
    {
      name: { he: 'ייעוץ חשבונאי', en: 'Accounting consultation', ar: 'استشارة محاسبية' },
      duration: { he: '30 דקות', en: '30 minutes', ar: '30 دقيقة' },
    },
    {
      name: { he: 'הכנת דוחות', en: 'Report preparation', ar: 'إعداد التقارير' },
      duration: { he: 'שעה', en: '1 hour', ar: 'ساعة واحدة' },
    },
    {
      name: { he: 'פגישת מעקב חשבונאית', en: 'Accounting follow-up', ar: 'متابعة محاسبية' },
      duration: { he: '45 דקות', en: '45 minutes', ar: '45 دقيقة' },
    },
  ],
  siteName: { he: 'משרד חשבונאות', en: 'Accounting Office', ar: 'مكتب محاسبة' },
  homeContent: {
    he: { title: 'קביעת תור בקלות', caption: 'בחרו שירות, זמן והשלימו את הפרטים' },
    en: { title: 'Book an appointment', caption: 'Choose a service, time, and enter your details' },
    ar: { title: 'احجز موعدك بسهولة', caption: 'اختر الخدمة والوقت وأكمل بياناتك' },
  },
  location: { he: 'טירה', en: 'Tira', ar: 'الطيرة' },
  hours: {
    openingTime: '08:30',
    closingTime: '17:00',
    weekendBlockStart: '11:00',
    weekendBlockEnd: '16:00',
  },
};
