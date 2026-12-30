import Feather from '@expo/vector-icons/Feather';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications/build/NotificationChannelManager.types';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { copy, languageNames, Language } from '@/constants/i18n';
import { defaultSiteSettings, SiteSettings } from '@/types/site-settings';

type Tab = 'home' | 'calendar';
type AccessMode = 'choose' | 'staff-login' | 'staff' | 'customer';
type Appointment = {
  id: number;
  clientName: string;
  numberphone: string;
  provider?: string;
  service: string;
  address: string;
  time: string;
  date: string;
  status: 'confirmed' | 'pending';
};

const initialAppointments: Appointment[] = [
  { id: 1, clientName: 'תאמר עבד אלחי', numberphone: '050-6863600', service: 'ייעוץ חשבונאי', address: 'טירה', time: '09:00', date: '16 דצמבר', status: 'confirmed' },
  { id: 2, clientName: 'איהאב חאסקיה', numberphone: '050-5965242', service: 'הכנת דוחות', address: 'טירה', time: '10:30', date: '16 דצמבר', status: 'confirmed' },
  { id: 3, clientName: 'נור אבו ראדי', numberphone: '052-6031972', service: 'פגישת מעקב חשבונאית', address: 'טירה', time: '12:15', date: '16 דצמבר', status: 'pending' },
  { id: 4, clientName: 'מוהנד חאסקיה', numberphone: '052-3080365', service: 'ייעוץ חשבונאי', address: 'טירה', time: '16:00', date: '16 דצמבר', status: 'confirmed' },
];

const tabs: { key: Tab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { key: 'home', label: 'בית', icon: 'home' },
  { key: 'calendar', label: 'לוח שנה', icon: 'calendar' },
];

const apiEndpoint = (path: string) => {
  const base = process.env.EXPO_PUBLIC_SMS_API_URL?.replace(/\/$/, '');
  return base ? `${base}/${path}` : `/${path}`;
};

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function createBookingSlots(openingTime: string, closingTime: string) {
  const start = timeToMinutes(openingTime);
  const end = timeToMinutes(closingTime);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) return [];

  const slots: string[] = [];
  for (let minutes = start; minutes <= end; minutes += 30) {
    slots.push(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
  }
  return slots;
}

function startOfWeek(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - result.getDay());
  return result;
}

function addMonths(date: Date, count: number) {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + count);
  result.setDate(Math.min(day, new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate()));
  return result;
}

function formatLocalDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function appointmentMonthKey(date: string, fallbackYear: number) {
  const iso = /^(\d{4})-(\d{2})-\d{2}$/.exec(date);
  if (iso) return `${iso[1]}-${iso[2]}`;

  const months: Record<string, number> = {
    'ינואר': 1, 'פברואר': 2, 'מרץ': 3, 'אפריל': 4, 'מאי': 5, 'יוני': 6,
    'יולי': 7, 'אוגוסט': 8, 'ספטמבר': 9, 'אוקטובר': 10, 'נובמבר': 11, 'דצמבר': 12,
  };
  const monthName = Object.keys(months).find((name) => date.includes(name));
  if (!monthName) return null;
  return `${fallbackYear}-${String(months[monthName]).padStart(2, '0')}`;
}

function isWeekendSlotBlocked(slot: string, date: Date, hours: SiteSettings['hours']) {
  if (date.getDay() === 5) return true;
  if (date.getDay() !== 6) return false;
  const value = timeToMinutes(slot);
  return value < timeToMinutes(hours.weekendBlockStart) || value > timeToMinutes(hours.weekendBlockEnd);
}

function serviceSlotCount(service: { duration: Record<Language, string> } | undefined) {
  if (!service) return 1;
  const text = `${service.duration.he} ${service.duration.en} ${service.duration.ar}`;
  if (/30|٣٠/.test(text)) return 1;
  return /45|ساعة|שעה|hour|٤٥/.test(text) ? 2 : 2;
}

function getRequiredSlots(start: string, slotCount: number) {
  const startMinutes = timeToMinutes(start);
  return Array.from({ length: slotCount }, (_, index) => {
    const minutes = startMinutes + index * 30;
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  });
}

export default function Index() {
  const { width } = useWindowDimensions();
  const { staff } = useLocalSearchParams<{ staff?: string }>();
  const [accessMode, setAccessMode] = useState<AccessMode>(staff === '1' ? 'staff' : 'choose');
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [siteSettingsError, setSiteSettingsError] = useState<string | null>(null);
  const [siteSettingsSaving, setSiteSettingsSaving] = useState(false);
  const [siteSettingsSaved, setSiteSettingsSaved] = useState(false);
  const [language, setLanguage] = useState<Language>('he');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'pending'>('all');
  const [selectedClient, setSelectedClient] = useState<Appointment | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [selectedTime, setSelectedTime] = useState('10:00');
  const [selectedProvider, setSelectedProvider] = useState(0);
  const [providerChosen, setProviderChosen] = useState(false);
  const [selectedService, setSelectedService] = useState(0);
  const [bookingName, setBookingName] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingArea, setBookingArea] = useState('');
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [smsStatus, setSmsStatus] = useState<'idle' | 'sending' | 'sent' | 'failed' | 'not_configured'>('idle');
  const [staffSmsStatus, setStaffSmsStatus] = useState<'idle' | 'sending' | 'sent' | 'failed' | 'not_configured'>('idle');
  const [notificationPrompt, setNotificationPrompt] = useState(staff === '1');
  const [, setNotificationStatus] = useState<'idle' | 'enabled' | 'denied'>('idle');
  const availableSlots = useMemo(
    () => createBookingSlots(siteSettings.hours.openingTime, siteSettings.hours.closingTime),
    [siteSettings.hours.openingTime, siteSettings.hours.closingTime]
  );

  const selectedProviderIndex = Math.min(selectedProvider, Math.max(0, siteSettings.providers.length - 1));
  const selectedServiceIndex = Math.min(selectedService, Math.max(0, siteSettings.services.length - 1));
  const selectedServiceDetails = siteSettings.services[selectedServiceIndex];
  const requiredSlotCount = serviceSlotCount(selectedServiceDetails);
  const canReserveSlot = (slot: string, date: Date, providerIdOverride?: string, slotCountOverride?: number) => {
    const providerId = providerIdOverride ?? siteSettings.providers[selectedProviderIndex]?.id;
    const requiredSlots = getRequiredSlots(slot, slotCountOverride ?? requiredSlotCount);
    return requiredSlots.every((requiredSlot) => {
      if (!availableSlots.includes(requiredSlot)) return false;
      if (isWeekendSlotBlocked(requiredSlot, date, siteSettings.hours)) return false;
      return !appointments.some((appointment) =>
        appointment.date === formatLocalDate(date)
        && appointment.time === requiredSlot
        && appointment.provider === providerId
      );
    });
  };
  const bookingDates = useMemo(() => {
    const locale = language === 'he' ? 'he-IL' : language === 'ar' ? 'ar' : 'en-US';
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);
      return {
        date,
        day: new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date),
        dateLabel: String(date.getDate()),
      };
    });
  }, [weekStart, language]);

  const selectedMonthLabel = useMemo(() => {
    const locale = language === 'he' ? 'he-IL' : language === 'ar' ? 'ar' : 'en-US';
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(selectedDate);
  }, [selectedDate, language]);

  useEffect(() => {
    const removeExpiredAppointments = () => {
      const now = new Date();
      const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      setAppointments((current) => current.filter((appointment) => {
        const appointmentMonth = appointmentMonthKey(appointment.date, now.getFullYear());
        return appointmentMonth === null || appointmentMonth >= currentMonthKey;
      }));
    };

    removeExpiredAppointments();
    const interval = setInterval(removeExpiredAppointments, 60_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    const loadSiteSettings = async () => {
      try {
        const response = await fetch(apiEndpoint('site-settings'));
        if (!response.ok) {
          if (active) setSiteSettingsError(copy[language].siteSettingsLoadFailed);
          return;
        }
        const result = await response.json() as { settings: SiteSettings };
        if (active) {
          setSiteSettings({ ...defaultSiteSettings, ...result.settings });
          setSiteSettingsError(null);
        }
      } catch {
        if (active) setSiteSettingsError(copy[language].siteSettingsLoadFailed);
      }
    };
    void loadSiteSettings();
    return () => {
      active = false;
    };
  }, [language]);

  const filteredAppointments = useMemo(() => appointments.filter((item) => {
    const matchesSearch = `${item.clientName} ${item.numberphone} ${item.service}`.includes(search);
    const matchesFilter = filter === 'all' || item.status === filter;
    return matchesSearch && matchesFilter;
  }), [appointments, search, filter]);

  const openAppointment = (item: Appointment) => setSelectedClient(item);

  const chooseCustomer = () => {
    setAccessMode('customer');
    setBookingName('');
    setBookingPhone('');
    setActiveTab('home');
  };

  const openCalendar = () => {
    setSmsStatus('idle');
    setStaffSmsStatus('idle');
    setBookingConfirmed(false);
    const today = new Date();
    setWeekStart(startOfWeek(today));
    setSelectedDate(today);
    setSelectedTime('10:00');
    setBookingName('');
    setBookingPhone('');
    setBookingArea('');
    setProviderChosen(false);
    setBookingOpen(true);
  };

  const advanceWeek = () => {
    setWeekStart((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + 7);
      return next;
    });
    setSelectedDate((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + 7);
      return next;
    });
  };

  const advanceMonth = () => {
    const next = addMonths(selectedDate, 1);
    setSelectedDate(next);
    setWeekStart(startOfWeek(next));
  };

  const goBackWeek = () => {
    setWeekStart((current) => {
      const previous = new Date(current);
      previous.setDate(previous.getDate() - 7);
      return previous;
    });
    setSelectedDate((current) => {
      const previous = new Date(current);
      previous.setDate(previous.getDate() - 7);
      return previous;
    });
  };

  const goBackMonth = () => {
    const previous = addMonths(selectedDate, -1);
    setSelectedDate(previous);
    setWeekStart(startOfWeek(previous));
  };

  const signOut = async () => {
    try {
      const response = await fetch(apiEndpoint('staff-logout'), {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Staff sign-out failed.');

      const settingsResponse = await fetch(apiEndpoint('site-settings'), { credentials: 'include' });
      if (!settingsResponse.ok) throw new Error('Could not reload public site settings.');
      const result = await settingsResponse.json() as { settings: SiteSettings };
      setSiteSettings({ ...defaultSiteSettings, ...result.settings });
      setSiteSettingsError(null);
    } catch (error) {
      console.error('Could not complete staff sign-out.', error);
      setSiteSettingsError(copy[language].siteSettingsLoadFailed);
    } finally {
      setAccessMode('choose');
      setBookingOpen(false);
      setActiveTab('home');
    }
  };

  const requestStaffNotifications = async () => {
    try {
      let granted = false;
      if (Platform.OS === 'web') {
        if ('Notification' in globalThis) {
          granted = await Notification.requestPermission() === 'granted';
        }
      } else {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('staff-bookings', {
            name: 'Staff booking notifications',
            importance: AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            enableVibrate: true,
          });
        }
        const result = await Notifications.requestPermissionsAsync();
        granted = result.status === 'granted';
      }
      setNotificationStatus(granted ? 'enabled' : 'denied');
      setNotificationPrompt(false);
    } catch {
      setNotificationStatus('denied');
      setNotificationPrompt(false);
    }
  };

  const saveSiteSettings = async (settings: SiteSettings) => {
    setSiteSettingsSaving(true);
    setSiteSettingsSaved(false);
    setSiteSettingsError(null);
    try {
      const response = await fetch(apiEndpoint('site-settings'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ settings }),
      });
      if (!response.ok) {
        setSiteSettingsError(response.status === 401
          ? copy[language].staffSessionExpired
          : copy[language].siteSettingsSaveFailed);
        return;
      }
      setSiteSettings({ ...defaultSiteSettings, ...settings });
      setSiteSettingsSaved(true);
    } catch {
      setSiteSettingsError(copy[language].siteSettingsSaveFailed);
    } finally {
      setSiteSettingsSaving(false);
    }
  };

  if (accessMode === 'choose' || accessMode === 'staff-login') {
    return (
      <EntryScreen
        language={language}
        onLanguageChange={setLanguage}
        onChooseCustomer={chooseCustomer}
        onChooseStaff={() => router.push('/staff-signin')}
      />
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { direction: language === 'en' ? 'ltr' : 'rtl' }]}>
      <View style={styles.shell}>
        <Header
          activeTab={activeTab}
          siteName={siteSettings.siteName[language]}
          onSearch={setSearch}
          language={language}
          onLanguageChange={setLanguage}
          customerMode={accessMode === 'customer'}
          onSignOut={signOut}
        />

        <ScrollView
          style={styles.mainScroll}
          contentContainerStyle={[styles.content, width > 900 && styles.contentWide]}
          showsVerticalScrollIndicator={false}>
          {accessMode === 'staff' && notificationPrompt && (
            <View style={styles.notificationPrompt}>
              <View style={styles.notificationPromptIcon}>
                <Feather name="bell" size={20} color="#A98E4F" />
              </View>
              <View style={styles.notificationPromptText}>
                <Text style={styles.notificationPromptTitle}>{copy[language].enableNotificationsTitle}</Text>
                <Text style={styles.notificationPromptCaption}>{copy[language].enableNotificationsCaption}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => void requestStaffNotifications()}
                style={styles.notificationEnableButton}>
                <Text style={styles.notificationEnableButtonText}>{copy[language].enableNotifications}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setNotificationStatus('denied');
                  setNotificationPrompt(false);
                }}
                style={styles.notificationLaterButton}>
                <Text style={styles.notificationLaterButtonText}>{copy[language].notNow}</Text>
              </Pressable>
            </View>
          )}
          {activeTab === 'home' && accessMode === 'customer' && (
            <View style={styles.customerHome}>
              <View style={styles.customerHero}>
                <View style={styles.customerHeroIcon}>
                  <Feather name="calendar" size={24} color="#3A2F40" />
                </View>
                <Text style={styles.customerHeroTitle}>{siteSettings.homeContent[language].title}</Text>
                <Text style={styles.customerHeroCaption}>{siteSettings.homeContent[language].caption}</Text>
                <View style={styles.customerLocation}>
                  <Feather name="map-pin" size={15} color="#A98E4F" />
                  <Text style={styles.customerLocationText}>{siteSettings.location[language]}</Text>
                </View>
              </View>

              <Pressable style={styles.customerBookButton} onPress={openCalendar}>
                <Feather name="plus" size={18} color="#fff" />
                <Text style={styles.customerBookButtonText}>{copy[language].newAppointment}</Text>
              </Pressable>
            </View>
          )}

          {activeTab === 'home' && accessMode === 'staff' && (
            <>
              <View style={styles.hero}>
                <View style={styles.heroText}>
                  <Text style={styles.eyebrow}>{copy[language].eyebrow}</Text>
                  <Text style={styles.heroTitle}>{copy[language].goodMorning}</Text>
                  <Text style={styles.heroSubtitle}>{copy[language].heroSubtitle}</Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <StatCard icon="calendar" value={String(appointments.length)} label={copy[language].monthlyAppointments} accent="#E9DDFF" />
                <StatCard icon="check-circle" value={String(appointments.filter((item) => item.status === 'confirmed').length)} label={copy[language].completed} accent="#DDF4EA" />
                <StatCard icon="clock" value={String(appointments.filter((item) => item.status === 'pending').length)} label={copy[language].pending} accent="#FFE5CF" />
              </View>

              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>{copy[language].closeAppointments}</Text>
                  <Text style={styles.sectionCaption}>{filteredAppointments.length} {copy[language].appointmentsCount}</Text>
                </View>
                <View style={styles.filters}>
                  {([
                    ['all', copy[language].all],
                    ['confirmed', copy[language].confirmed],
                    ['pending', copy[language].waiting],
                  ] as const).map(([key, label]) => (
                    <Pressable
                      key={key}
                      onPress={() => setFilter(key)}
                      style={[styles.filterPill, filter === key && styles.filterPillActive]}>
                      <Text style={[styles.filterText, filter === key && styles.filterTextActive]}>{label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.appointmentList}>
                {filteredAppointments.map((item) => (
                  <AppointmentCard key={item.id} item={item} onPress={() => openAppointment(item)} />
                ))}
                {filteredAppointments.length === 0 && (
                  <View style={styles.emptyState}>
                    <Feather name="search" size={30} color="#A49AAF" />
                    <Text style={styles.emptyTitle}>{copy[language].noAppointments}</Text>
                  </View>
                )}
              </View>
            </>
          )}

          {accessMode === 'staff' && activeTab === 'calendar' && <CalendarPanel language={language} appointments={appointments} />}
        </ScrollView>

        {accessMode === 'staff' && <View style={styles.bottomNav}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.key}
              style={styles.navItem}
              onPress={() => setActiveTab(tab.key)}>
              <View style={[styles.navIconWrap, activeTab === tab.key && styles.navIconWrapActive]}>
                <Feather name={tab.icon} size={20} color={activeTab === tab.key ? '#FFFFFF' : '#8E8794'} />
              </View>
              <Text style={[styles.navLabel, activeTab === tab.key && styles.navLabelActive]}>
                {copy[language][tab.key]}
              </Text>
            </Pressable>
          ))}
        </View>}
      </View>

      <Modal visible={selectedClient !== null} transparent animationType="fade" onRequestClose={() => setSelectedClient(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setSelectedClient(null)}>
          <Pressable style={styles.modalCard} onPress={(event) => event.stopPropagation()}>
            {selectedClient && (
              <>
                <View style={styles.modalHandle} />
                <Text style={styles.modalName}>{selectedClient.clientName}</Text>
                <Text style={styles.modalService}>{selectedClient.service}</Text>
                <View style={styles.modalDetails}>
                  <Detail icon="clock" label={selectedClient.time} />
                  <Detail icon="phone" label={selectedClient.numberphone} />
                  <Detail icon="map-pin" label={selectedClient.address} />
                  {selectedClient.provider && (
                    <Detail icon="user" label={`${copy[language].assignedStaff}: ${selectedClient.provider}`} />
                  )}
                </View>
                <Pressable style={styles.modalPrimary} onPress={() => setSelectedClient(null)}>
                  <Text style={styles.modalPrimaryText}>{copy[language].finishAppointment}</Text>
                </Pressable>
                <Pressable style={styles.modalSecondary} onPress={() => setSelectedClient(null)}>
                  <Text style={styles.modalSecondaryText}>{copy[language].close}</Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={bookingOpen} transparent animationType="slide" onRequestClose={() => setBookingOpen(false)}>
        <View style={styles.bookingBackdrop}>
          <View style={styles.bookingCard}>
            <View style={styles.modalHandle} />
            <View style={styles.bookingHeader}>
              <Pressable style={styles.bookingClose} onPress={() => setBookingOpen(false)}>
                <Feather name="x" size={20} color="#4A404F" />
              </Pressable>
              <Text style={styles.bookingTitle}>{copy[language].bookingTitle}</Text>
              <View style={{ width: 40 }} />
            </View>
            {bookingConfirmed ? (
              <View style={styles.bookingSuccess}>
                <View style={styles.successIcon}><Feather name="check" size={30} color="#fff" /></View>
                <Text style={styles.successTitle}>{copy[language].successTitle}</Text>
                <Text style={styles.successText}>{copy[language].successText}</Text>
                {smsStatus === 'sending' ? (
                  <Text style={styles.smsStatus}>جارٍ إرسال إشعار SMS…</Text>
                ) : smsStatus === 'sent' ? (
                  <Text style={styles.smsStatus}>تم إرسال الإشعار إلى رقم العميل.</Text>
                ) : smsStatus === 'not_configured' ? (
                  <Text style={styles.smsStatus}>تم الحجز، لكن Twilio غير مكوّن بعد.</Text>
                ) : smsStatus === 'failed' ? (
                  <Text style={styles.smsStatus}>تم الحجز، تعذر إرسال إشعار SMS.</Text>
                ) : null}
                {staffSmsStatus === 'sending' ? (
                  <Text style={styles.smsStatus}>{copy[language].staffNotificationSending}</Text>
                ) : staffSmsStatus === 'sent' ? (
                  <Text style={styles.smsStatus}>{copy[language].staffNotificationSent}</Text>
                ) : staffSmsStatus === 'not_configured' ? (
                  <Text style={styles.smsStatus}>{copy[language].staffNotificationNotConfigured}</Text>
                ) : staffSmsStatus === 'failed' ? (
                  <Text style={styles.smsStatus}>{copy[language].staffNotificationFailed}</Text>
                ) : null}
                <Pressable
                  style={styles.bookingConfirm}
                  onPress={() => {
                    setBookingConfirmed(false);
                    setBookingOpen(false);
                  }}>
                  <Text style={styles.bookingConfirmText}>{copy[language].backToDashboard}</Text>
                </Pressable>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.bookingContent}>
                <Text style={styles.bookingSection}>{copy[language].chooseProvider}</Text>
                <View style={styles.bookingOptions}>
                  {siteSettings.providers.map((provider, index) => (
                    <Pressable
                      key={provider.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: providerChosen && selectedProviderIndex === index }}
                      onPress={() => {
                        setSelectedProvider(index);
                        setProviderChosen(true);
                        setSelectedProvider(index);
                        const providerId = siteSettings.providers[index]?.id;
                        const available = availableSlots.find((slot) => canReserveSlot(slot, selectedDate, providerId));
                        if (available) setSelectedTime(available);
                      }}
                      style={[styles.bookingOption, providerChosen && selectedProviderIndex === index && styles.bookingOptionActive]}>
                      <Text style={[styles.bookingOptionText, providerChosen && selectedProviderIndex === index && styles.bookingOptionTextActive]}>{provider.name}</Text>
                      <View style={[styles.radio, providerChosen && selectedProviderIndex === index && styles.radioActive]} />
                    </Pressable>
                  ))}
                </View>

                {providerChosen && (
                  <>
                <Text style={styles.bookingSection}>{copy[language].chooseDate}</Text>
                <Text style={styles.bookingMonthLabel}>{selectedMonthLabel}</Text>
                <View style={styles.bookingDateNavigation}>
                  <Pressable style={styles.bookingDateNavigationButton} onPress={goBackMonth}>
                    <Feather name={language === 'en' ? 'chevron-left' : 'chevron-right'} size={18} color="#514857" />
                    <Text style={styles.bookingDateNavigationText}>{copy[language].previousMonth}</Text>
                  </Pressable>
                  <Pressable style={styles.bookingDateNavigationButton} onPress={goBackWeek}>
                    <Feather name={language === 'en' ? 'chevron-left' : 'chevron-right'} size={18} color="#514857" />
                    <Text style={styles.bookingDateNavigationText}>{copy[language].previousWeek}</Text>
                  </Pressable>
                  <Pressable style={styles.bookingDateNavigationButton} onPress={advanceWeek}>
                    <Feather name={language === 'en' ? 'chevron-right' : 'chevron-left'} size={18} color="#514857" />
                    <Text style={styles.bookingDateNavigationText}>{copy[language].nextWeek}</Text>
                  </Pressable>
                  <Pressable style={styles.bookingDateNavigationButton} onPress={advanceMonth}>
                    <Feather name={language === 'en' ? 'chevron-right' : 'chevron-left'} size={18} color="#514857" />
                    <Text style={styles.bookingDateNavigationText}>{copy[language].nextMonth}</Text>
                  </Pressable>
                </View>
                <View style={styles.bookingDates}>
                  {bookingDates.map((item) => {
                    const selected = formatLocalDate(selectedDate) === formatLocalDate(item.date);
                    const fridayClosed = item.date.getDay() === 5;
                    return (
                      <Pressable
                        key={formatLocalDate(item.date)}
                        disabled={fridayClosed}
                        onPress={() => {
                          setSelectedDate(item.date);
                          const available = availableSlots.find((slot) =>
                            canReserveSlot(slot, item.date)
                          );
                          if (available) setSelectedTime(available);
                        }}
                        style={[
                          styles.bookingDay,
                          selected && styles.bookingDayActive,
                          fridayClosed && styles.bookingDayDisabled,
                        ]}>
                        <Text style={[
                          styles.bookingDayName,
                          selected && styles.bookingDayNameActive,
                          fridayClosed && styles.bookingDayTextDisabled,
                        ]}>{item.day}</Text>
                        <Text style={[
                          styles.bookingDayDate,
                          selected && styles.bookingDayDateActive,
                          fridayClosed && styles.bookingDayTextDisabled,
                        ]}>{item.dateLabel}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.bookingSection}>{copy[language].chooseTime}</Text>
                <View style={styles.bookingSlots}>
                  {availableSlots.map((slot) => {
                    const blocked = !canReserveSlot(slot, selectedDate);
                    const requiredSlots = getRequiredSlots(slot, requiredSlotCount);
                    const rangeSelected = requiredSlots.includes(slot)
                      && getRequiredSlots(selectedTime, requiredSlotCount).includes(slot);
                    return (
                      <Pressable
                        key={slot}
                        disabled={blocked}
                        onPress={() => setSelectedTime(slot)}
                        style={[
                          styles.bookingSlot,
                          rangeSelected && styles.bookingSlotActive,
                          blocked && styles.bookingSlotDisabled,
                        ]}>
                        <Text style={[
                          styles.bookingSlotText,
                          rangeSelected && styles.bookingSlotTextActive,
                          blocked && styles.bookingSlotTextDisabled,
                        ]}>{slot}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.bookingSection}>{copy[language].chooseService}</Text>
                <View style={styles.bookingOptions}>
                  {siteSettings.services.map((service, index) => (
                    <Pressable
                      key={service.name.he}
                      onPress={() => {
                        setSelectedService(index);
                        const nextCount = serviceSlotCount(service);
                        const nextSlots = getRequiredSlots(selectedTime, nextCount);
                        if (!nextSlots.every((slot) =>
                          availableSlots.includes(slot)
                          && canReserveSlot(selectedTime, selectedDate, undefined, nextCount)
                        )) {
                          const available = availableSlots.find((slot) =>
                            getRequiredSlots(slot, nextCount).every((requiredSlot) => {
                              if (!availableSlots.includes(requiredSlot)) return false;
                              if (isWeekendSlotBlocked(requiredSlot, selectedDate, siteSettings.hours)) return false;
                              return !appointments.some((appointment) =>
                                appointment.date === formatLocalDate(selectedDate)
                                && appointment.time === requiredSlot
                                && appointment.provider === siteSettings.providers[selectedProviderIndex]?.id
                              );
                            })
                          );
                          if (available) setSelectedTime(available);
                        }
                      }}
                      style={[styles.bookingOption, selectedServiceIndex === index && styles.bookingOptionActive]}>
                      <Text style={[styles.bookingOptionText, selectedServiceIndex === index && styles.bookingOptionTextActive]}>{service.duration[language]}</Text>
                      <View style={[styles.radio, selectedServiceIndex === index && styles.radioActive]} />
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.bookingSection}>{copy[language].clientDetails}</Text>
                <View style={styles.bookingForm}>
                  <TextInput
                    value={bookingName}
                    onChangeText={setBookingName}
                    placeholder={copy[language].fullName}
                    placeholderTextColor="#AAA2AD"
                    style={styles.bookingInput}
                  />
                  <TextInput
                    value={bookingPhone}
                    onChangeText={setBookingPhone}
                    placeholder={copy[language].phoneNumber}
                    placeholderTextColor="#AAA2AD"
                    style={styles.bookingInput}
                    keyboardType="phone-pad"
                  />
                  <TextInput
                    value={bookingArea}
                    onChangeText={setBookingArea}
                    placeholder={copy[language].area}
                    placeholderTextColor="#AAA2AD"
                    style={styles.bookingInput}
                  />
                </View>

                <Pressable
                  style={styles.bookingConfirm}
                  onPress={async () => {
                    const blocked = isWeekendSlotBlocked(selectedTime, selectedDate, siteSettings.hours);
                    const selectedStaffMember = siteSettings.providers[selectedProviderIndex];
                    const requiredSlots = getRequiredSlots(selectedTime, requiredSlotCount);
                    const alreadyBooked = requiredSlots.some((slot) =>
                      appointments.some((appointment) =>
                        appointment.date === formatLocalDate(selectedDate)
                        && appointment.time === slot
                        && appointment.provider === selectedStaffMember?.id
                      )
                    );
                    if (blocked || alreadyBooked || !canReserveSlot(selectedTime, selectedDate)) return;
                    const appointmentDate = formatLocalDate(selectedDate);
                    const selectedServiceDetails = siteSettings.services[selectedServiceIndex];
                    if (!selectedServiceDetails || !selectedStaffMember) {
                      setStaffSmsStatus('failed');
                      setBookingConfirmed(true);
                      return;
                    }
                    const appointmentService = selectedServiceDetails.name[language];
                    const appointmentName = bookingName.trim() || copy[language].fullName;
                    setAppointments((current) => {
                      const slots = getRequiredSlots(selectedTime, requiredSlotCount);
                      return [
                        ...current,
                        ...slots.map((slot, index) => ({
                        id: Date.now() + index,
                        clientName: appointmentName,
                        numberphone: bookingPhone.trim() || '—',
                        provider: selectedStaffMember.id,
                        service: appointmentService,
                        address: bookingArea.trim() || '—',
                        time: slot,
                        date: appointmentDate,
                        status: 'pending',
                        } as Appointment)),
                      ];
                    });
                    setSmsStatus(bookingPhone.trim() ? 'sending' : 'idle');
                    setStaffSmsStatus('sending');
                    setBookingConfirmed(true);
                    const notificationRequests: Promise<void>[] = [
                      (async () => {
                        try {
                          const response = await fetch(apiEndpoint('notify-staff'), {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              providerId: selectedStaffMember.id,
                              name: appointmentName,
                              area: bookingArea.trim(),
                              date: appointmentDate,
                              time: selectedTime,
                              service: appointmentService,
                            }),
                          });
                          setStaffSmsStatus(response.status === 503 ? 'not_configured' : response.ok ? 'sent' : 'failed');
                        } catch {
                          setStaffSmsStatus('failed');
                        }
                      })(),
                    ];
                    if (bookingPhone.trim()) {
                      notificationRequests.push((async () => {
                        try {
                          const response = await fetch(apiEndpoint('send-sms'), {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              to: bookingPhone,
                              name: appointmentName,
                              date: appointmentDate,
                              time: selectedTime,
                              service: appointmentService,
                            }),
                          });
                          setSmsStatus(response.status === 503 ? 'not_configured' : response.ok ? 'sent' : 'failed');
                        } catch {
                          setSmsStatus('failed');
                        }
                      })());
                    }
                    await Promise.all(notificationRequests);
                  }}>
                  <Text style={styles.bookingConfirmText}>{copy[language].confirmAppointment}</Text>
                  <Feather name="check" size={18} color="#fff" />
                </Pressable>
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function EntryScreen({
  language,
  onLanguageChange,
  onChooseCustomer,
  onChooseStaff,
}: {
  language: Language;
  onLanguageChange: (value: Language) => void;
  onChooseCustomer: () => void;
  onChooseStaff: () => void;
}) {
  return (
    <SafeAreaView style={[styles.safe, styles.entrySafe, { direction: language === 'en' ? 'ltr' : 'rtl' }]}>
      <ScrollView contentContainerStyle={styles.entryContent} keyboardShouldPersistTaps="handled">
        <View style={styles.entryLanguageRow}>
          {(['ar', 'he', 'en'] as Language[]).map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: language === item }}
              hitSlop={4}
              onPress={() => onLanguageChange(item)}
              style={[styles.entryLanguageButton, language === item && styles.entryLanguageButtonActive]}>
              <Text style={[styles.entryLanguageText, language === item && styles.entryLanguageTextActive]}>
                {item === 'ar' ? 'العربية' : item === 'he' ? 'עברית' : 'English'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.entryBrand}>
          <View style={styles.entryBrandIcon}><Feather name="sun" size={27} color="#3A2F40" /></View>
          <Text style={styles.entryTitle}>{copy[language].welcomeTitle}</Text>
          <Text style={styles.entrySubtitle}>{copy[language].chooseRole}</Text>
        </View>

        <View style={styles.entryRoleList}>
            <Pressable accessibilityRole="button" style={styles.entryRoleCard} onPress={onChooseCustomer}>
              <View style={styles.entryRoleIcon}><Feather name="user" size={22} color="#A98E4F" /></View>
              <View style={styles.entryRoleText}>
                <Text style={styles.entryCardTitle}>{copy[language].customerRole}</Text>
                <Text style={styles.entryCardCaption}>{copy[language].customerRoleCaption}</Text>
              </View>
              <Feather name={language === 'en' ? 'chevron-right' : 'chevron-left'} size={20} color="#A49AAF" />
            </Pressable>
            <Pressable accessibilityRole="button" style={styles.entryRoleCard} onPress={onChooseStaff}>
              <View style={styles.entryRoleIcon}><Feather name="briefcase" size={22} color="#A98E4F" /></View>
              <View style={styles.entryRoleText}>
                <Text style={styles.entryCardTitle}>{copy[language].staffRole}</Text>
                <Text style={styles.entryCardCaption}>{copy[language].staffRoleCaption}</Text>
              </View>
              <Feather name={language === 'en' ? 'chevron-right' : 'chevron-left'} size={20} color="#A49AAF" />
            </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Header({ activeTab, siteName, onSearch, language, onLanguageChange, customerMode, onSignOut }: {
  activeTab: Tab;
  siteName: string;
  onSearch: (value: string) => void;
  language: Language;
  onLanguageChange: (language: Language) => void;
  customerMode: boolean;
  onSignOut: () => void;
}) {
  const title = activeTab === 'home'
    ? siteName
    : activeTab === 'calendar'
      ? copy[language].calendar
      : siteName;
  return (
    <View style={styles.header}>
      <View style={styles.brandMark}><Feather name="sun" size={20} color="#32253D" /></View>
      <Text style={styles.brandName}>{title}</Text>
      {activeTab === 'home' && !customerMode ? (
        <View style={styles.headerSearch}>
          <Feather name="search" size={17} color="#AAA3AF" />
          <TextInput
            style={styles.headerSearchInput}
            placeholder={copy[language].search}
            placeholderTextColor="#AAA3AF"
            onChangeText={onSearch}
          />
        </View>
      ) : null}
      <View style={styles.languageSwitch}>
        {(['he', 'en', 'ar'] as Language[]).map((item) => (
          <Pressable
            key={item}
            onPress={() => onLanguageChange(item)}
            style={[styles.languageButton, language === item && styles.languageButtonActive]}>
            <Text style={[styles.languageText, language === item && styles.languageTextActive]}>
              {item === 'he' ? 'ע׳' : item === 'en' ? 'EN' : 'ع'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copy[language].signOut}
        onPress={onSignOut}
        style={styles.signOutButton}>
        <Feather name="log-out" size={17} color="#817985" />
      </Pressable>
    </View>
  );
}

function StatCard({ icon, value, label, accent }: { icon: keyof typeof Feather.glyphMap; value: string; label: string; accent: string }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: accent }]}>
        <Feather name={icon} size={18} color="#514659" />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function AppointmentCard({ item, onPress }: { item: Appointment; onPress: () => void }) {
  return (
    <Pressable style={styles.appointmentCard} onPress={onPress}>
      <View style={styles.timeColumn}>
        <Text style={styles.appointmentTime}>{item.time}</Text>
        <View style={[styles.statusDot, item.status === 'confirmed' ? styles.statusConfirmed : styles.statusPending]} />
      </View>
      <View style={styles.appointmentInfo}>
        <Text style={styles.appointmentName}>{item.clientName}</Text>
        <Text style={styles.appointmentService}>{item.service}</Text>
        <View style={styles.locationRow}>
          <Feather name="map-pin" size={12} color="#9A939F" />
          <Text style={styles.locationText}>{item.address}</Text>
        </View>
      </View>
      <Feather name="chevron-left" size={19} color="#B0A9B4" />
    </Pressable>
  );
}

function Detail({ icon, label }: { icon: keyof typeof Feather.glyphMap; label: string }) {
  return (
    <View style={styles.detailRow}>
      <Feather name={icon} size={16} color="#796B82" />
      <Text style={styles.detailText}>{label}</Text>
    </View>
  );
}

function CalendarPanel({ language, appointments }: { language: Language; appointments: Appointment[] }) {
  const [activeDay, setActiveDay] = useState(2);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const currentMonthStart = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, []);

  const canMoveBack = useMemo(() =>
    weekStart.getTime() > currentMonthStart.getTime()
      || weekStart.getMonth() > currentMonthStart.getMonth()
      || weekStart.getFullYear() > currentMonthStart.getFullYear(),
  [weekStart, currentMonthStart]);

  const days = useMemo(() => {
    const locale = language === 'he' ? 'he-IL' : language === 'ar' ? 'ar' : 'en-US';
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);
      return {
        day: new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(date),
        date: String(date.getDate()),
        fullDate: formatLocalDate(date),
      };
    });
  }, [weekStart, language]);

  const monthLabel = useMemo(() => {
    const locale = language === 'he' ? 'he-IL' : language === 'ar' ? 'ar' : 'en-US';
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(weekStart);
  }, [weekStart, language]);

  const moveWeek = (count: number) => {
    if (count < 0) {
      setWeekStart((current) => {
        const next = new Date(current);
        next.setDate(next.getDate() - 7);
        return next.getTime() < currentMonthStart.getTime() ? current : next;
      });
      return;
    }
    setWeekStart((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + 7);
      return next;
    });
  };

  const moveMonth = (count: number) => {
    setWeekStart((current) => {
      const next = startOfWeek(addMonths(current, count));
      if (count < 0 && next.getTime() < currentMonthStart.getTime()) {
        return current;
      }
      return next;
    });
  };

  return (
    <View>
      <View style={styles.panelTitleRow}>
        <View>
          <Text style={styles.panelTitle}>{monthLabel}</Text>
          <Text style={styles.panelCaption}>{copy[language].today}</Text>
        </View>
        <View style={styles.calendarNavigation}>
          {canMoveBack && (
            <>
              <Pressable accessibilityRole="button" hitSlop={6} style={styles.calendarArrow} onPress={() => moveMonth(-1)}>
                <Feather name="chevrons-left" size={18} color="#514857" />
              </Pressable>
              <Pressable accessibilityRole="button" hitSlop={6} style={styles.calendarArrow} onPress={() => moveWeek(-1)}>
                <Feather name="chevron-left" size={18} color="#514857" />
              </Pressable>
            </>
          )}
          <Pressable accessibilityRole="button" hitSlop={6} style={styles.calendarArrow} onPress={() => moveWeek(1)}>
            <Feather name="chevron-right" size={18} color="#514857" />
          </Pressable>
          <Pressable accessibilityRole="button" hitSlop={6} style={styles.calendarArrow} onPress={() => moveMonth(1)}>
            <Feather name="chevrons-right" size={18} color="#514857" />
          </Pressable>
        </View>
      </View>
      <View style={styles.weekRow}>
        {days.map((item, index) => (
          <Pressable
            key={item.date}
            accessibilityRole="button"
            accessibilityState={{ selected: activeDay === index }}
            hitSlop={6}
            onPress={() => setActiveDay(index)}
            style={[styles.dayCell, activeDay === index && styles.dayCellActive]}>
            <Text style={[styles.dayName, activeDay === index && styles.dayNameActive]}>{item.day}</Text>
            <Text style={[styles.dayDate, activeDay === index && styles.dayDateActive]}>{item.date}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.timeline}>
        {appointments.map((item) => (
          <View key={item.id} style={styles.timelineRow}>
            <Text style={styles.timelineTime}>{item.time}</Text>
            <View style={styles.timelineLine} />
            <View style={styles.timelineCard}>
              <Text style={styles.timelineName}>{item.clientName}</Text>
              <Text style={styles.timelineService}>{item.service}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function ClientsPanel({ search, appointments, onSelect, language }: { search: string; appointments: Appointment[]; onSelect: (item: Appointment) => void; language: Language }) {
  const unique = appointments.filter((item, index, all) => all.findIndex((entry) => entry.clientName === item.clientName) === index);
  const filtered = unique.filter((item) => `${item.clientName} ${item.numberphone}`.includes(search));
  return (
    <View>
      <Text style={styles.panelTitle}>{copy[language].clients}</Text>
      <Text style={styles.panelCaption}>{filtered.length} {copy[language].activeClients}</Text>
      <View style={styles.clientGrid}>
        {filtered.map((item) => (
          <Pressable key={item.id} style={styles.clientCard} onPress={() => onSelect(item)}>
            <Text style={styles.clientName}>{item.clientName}</Text>
            <Text style={styles.clientPhone}>{item.numberphone}</Text>
            <View style={styles.clientMeta}><Text style={styles.clientMetaText}>4 {copy[language].visits}</Text></View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function ProfilePanel({ language }: { language: Language }) {
  const rows = [
    ['bell', copy[language].notifications, copy[language].notificationsCaption],
    ['briefcase', copy[language].services, copy[language].servicesCaption],
    ['users', copy[language].team, copy[language].teamCaption],
    ['credit-card', copy[language].payments, copy[language].paymentsCaption],
  ] as const;
  return (
    <View>
      <View style={styles.profileHeader}>
        <View style={styles.profileAvatar}><Text style={styles.profileInitials}>ת</Text></View>
        <View><Text style={styles.profileName}>תאמר עבד אלחי</Text></View>
      </View>
      <View style={styles.settingsCard}>
        {rows.map(([icon, title, caption]) => (
          <Pressable key={title} style={styles.settingsRow}>
            <View style={styles.settingsIcon}><Feather name={icon} size={18} color="#67566E" /></View>
            <View style={styles.settingsText}><Text style={styles.settingsTitle}>{title}</Text><Text style={styles.settingsCaption}>{caption}</Text></View>
            <Feather name="chevron-left" size={18} color="#B4ADB7" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function AdminPanel({
  language,
  settings,
  error,
  saving,
  saved,
  onChange,
  onSave,
}: {
  language: Language;
  settings: SiteSettings;
  error: string | null;
  saving: boolean;
  saved: boolean;
  onChange: (settings: SiteSettings) => void;
  onSave: (settings: SiteSettings) => void;
}) {
  const [staffPasswords, setStaffPasswords] = useState<{ arabic?: string; hebrew?: string } | null>(null);
  const [passwordsError, setPasswordsError] = useState<string | null>(null);
  const [passwordsLoading, setPasswordsLoading] = useState(false);
  const [passwordsVisible, setPasswordsVisible] = useState(false);

  const toggleStaffPasswords = async () => {
    if (passwordsVisible) {
      setPasswordsVisible(false);
      setStaffPasswords(null);
      return;
    }

    setPasswordsLoading(true);
    setPasswordsError(null);
    try {
      const response = await fetch(apiEndpoint('staff-passwords'), { credentials: 'include' });
      if (response.status === 401) {
        setPasswordsError(copy[language].staffSessionExpired);
      } else if (response.status === 503) {
        setPasswordsError(copy[language].staffPasswordsNotConfigured);
      } else if (!response.ok) {
        setPasswordsError(copy[language].siteSettingsLoadFailed);
      } else {
        const result = await response.json() as { arabic?: string; hebrew?: string };
        setStaffPasswords(result);
        setPasswordsVisible(true);
      }
    } catch {
      setPasswordsError(copy[language].siteSettingsLoadFailed);
    } finally {
      setPasswordsLoading(false);
    }
  };

  const updateHome = (itemLanguage: Language, field: 'title' | 'caption', value: string) => {
    onChange({
      ...settings,
      homeContent: {
        ...settings.homeContent,
        [itemLanguage]: { ...settings.homeContent[itemLanguage], [field]: value },
      },
    });
  };

  const updateService = (index: number, group: 'name' | 'duration', itemLanguage: Language, value: string) => {
    const services = settings.services.map((service, serviceIndex) =>
      serviceIndex === index
        ? { ...service, [group]: { ...service[group], [itemLanguage]: value } }
        : service
    );
    onChange({ ...settings, services });
  };

  return (
    <View style={styles.adminContainer}>
      <Text style={styles.adminTitle}>{copy[language].adminTitle}</Text>
      <Text style={styles.adminDescription}>{copy[language].adminDescription}</Text>

      <View style={styles.adminSection}>
        <Pressable
          disabled={passwordsLoading}
          style={styles.adminSmallButton}
          onPress={() => void toggleStaffPasswords()}>
          <Text style={styles.adminSmallButtonText}>
            {passwordsLoading
              ? copy[language].adminSaving
              : passwordsVisible
                ? copy[language].hideStaffPasswords
                : copy[language].showStaffPasswords}
          </Text>
        </Pressable>
        {passwordsVisible && staffPasswords && (
          <>
            {staffPasswords.arabic && (
              <View style={styles.adminLanguageBlock}>
                <Text style={styles.adminLanguageTitle}>{copy[language].arabicPasswordLabel}</Text>
                <Text selectable style={styles.adminPassword}>{staffPasswords.arabic}</Text>
              </View>
            )}
            {staffPasswords.hebrew && (
              <View style={styles.adminLanguageBlock}>
                <Text style={styles.adminLanguageTitle}>{copy[language].hebrewPasswordLabel}</Text>
                <Text selectable style={styles.adminPassword}>{staffPasswords.hebrew}</Text>
              </View>
            )}
          </>
        )}
        {passwordsError && <Text accessibilityRole="alert" style={styles.adminError}>{passwordsError}</Text>}
      </View>

      <View style={styles.adminSection}>
        <Text style={styles.adminSectionTitle}>{copy[language].adminHomeContent}</Text>
        {(['ar', 'he', 'en'] as Language[]).map((itemLanguage) => (
          <View key={itemLanguage} style={styles.adminLanguageBlock}>
            <Text style={styles.adminLanguageTitle}>{languageNames[itemLanguage]}</Text>
            <TextInput
              value={settings.siteName[itemLanguage]}
              onChangeText={(value) => onChange({
                ...settings,
                siteName: { ...settings.siteName, [itemLanguage]: value },
              })}
              placeholder={copy[language].adminSiteName}
              style={styles.adminInput}
            />
            <TextInput
              value={settings.homeContent[itemLanguage].title}
              onChangeText={(value) => updateHome(itemLanguage, 'title', value)}
              placeholder={copy[language].adminTitle}
              style={styles.adminInput}
            />
            <TextInput
              value={settings.homeContent[itemLanguage].caption}
              onChangeText={(value) => updateHome(itemLanguage, 'caption', value)}
              placeholder={copy[language].adminDescription}
              style={styles.adminInput}
            />
            <TextInput
              value={settings.location[itemLanguage]}
              onChangeText={(value) => onChange({
                ...settings,
                location: { ...settings.location, [itemLanguage]: value },
              })}
              placeholder={copy[language].adminLocation}
              style={styles.adminInput}
            />
          </View>
        ))}
        <View style={styles.adminLanguageBlock}>
          <Text style={styles.adminLanguageTitle}>{copy[language].adminHours}</Text>
          <Text style={styles.adminDescription}>{copy[language].adminWeekendBlockNote}</Text>
          {([
            ['openingTime', copy[language].openingTimeLabel],
            ['closingTime', copy[language].closingTimeLabel],
          ] as const).map(([field, label]) => (
            <TextInput
              key={field}
              value={settings.hours[field]}
              onChangeText={(value) => onChange({
                ...settings,
                hours: { ...settings.hours, [field]: value },
              })}
              placeholder={`${label} (${field})`}
              style={styles.adminInput}
            />
          ))}
        </View>
      </View>

      <View style={styles.adminSection}>
        <View style={styles.adminSectionHeader}>
          <Text style={styles.adminSectionTitle}>{copy[language].adminWorkers}</Text>
          <Pressable
            style={styles.adminSmallButton}
            onPress={() => onChange({
              ...settings,
              providers: [...settings.providers, { id: `staff-${Date.now()}`, name: '', phone: '' }],
            })}>
            <Text style={styles.adminSmallButtonText}>{copy[language].adminAdd}</Text>
          </Pressable>
        </View>
        {settings.providers.map((provider, index) => (
          <View key={provider.id} style={styles.adminItemCard}>
            <TextInput
              value={provider.name}
              onChangeText={(name) => onChange({
                ...settings,
                providers: settings.providers.map((item, itemIndex) => itemIndex === index ? { ...item, name } : item),
              })}
              placeholder={copy[language].adminName}
              style={styles.adminInput}
            />
            <TextInput
              value={provider.phone ?? ''}
              onChangeText={(phone) => onChange({
                ...settings,
                providers: settings.providers.map((item, itemIndex) => itemIndex === index ? { ...item, phone } : item),
              })}
              placeholder={copy[language].adminPhone}
              keyboardType="phone-pad"
              style={styles.adminInput}
            />
            <Pressable
              style={styles.adminRemoveButton}
              onPress={() => onChange({
                ...settings,
                providers: settings.providers.filter((item) => item.id !== provider.id),
              })}>
              <Text style={styles.adminRemoveText}>{copy[language].adminRemove}</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <View style={styles.adminSection}>
        <View style={styles.adminSectionHeader}>
          <Text style={styles.adminSectionTitle}>{copy[language].adminServices}</Text>
          <Pressable
            style={styles.adminSmallButton}
            onPress={() => onChange({
              ...settings,
              services: [...settings.services, {
                name: { he: '', en: '', ar: '' },
                duration: { he: '', en: '', ar: '' },
              }],
            })}>
            <Text style={styles.adminSmallButtonText}>{copy[language].adminAdd}</Text>
          </Pressable>
        </View>
        {settings.services.map((service, index) => (
          <View key={`service-${index}`} style={styles.adminItemCard}>
            {(['ar', 'he', 'en'] as Language[]).map((itemLanguage) => (
              <View key={itemLanguage} style={styles.adminLanguageBlock}>
                <Text style={styles.adminLanguageTitle}>{languageNames[itemLanguage]}</Text>
                <TextInput
                  value={service.name[itemLanguage]}
                  onChangeText={(value) => updateService(index, 'name', itemLanguage, value)}
                  placeholder={copy[language].adminName}
                  style={styles.adminInput}
                />
                <TextInput
                  value={service.duration[itemLanguage]}
                  onChangeText={(value) => updateService(index, 'duration', itemLanguage, value)}
                  placeholder={copy[language].adminDuration}
                  style={styles.adminInput}
                />
              </View>
            ))}
            <Pressable
              style={styles.adminRemoveButton}
              onPress={() => onChange({
                ...settings,
                services: settings.services.filter((_, serviceIndex) => serviceIndex !== index),
              })}>
              <Text style={styles.adminRemoveText}>{copy[language].adminRemove}</Text>
            </Pressable>
          </View>
        ))}
      </View>

      {error && <Text accessibilityRole="alert" style={styles.adminError}>{error}</Text>}
      {saved && <Text style={styles.adminSuccess}>{copy[language].adminSaved}</Text>}
      <Pressable
        disabled={saving}
        style={[styles.adminSaveButton, saving && styles.entryButtonDisabled]}
        onPress={() => void onSave(settings)}>
        <Text style={styles.bookingConfirmText}>{saving ? copy[language].adminSaving : copy[language].adminSave}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F1F5' },
  entrySafe: { justifyContent: 'center' },
  entryContent: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 28 },
  entryLanguageRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 34 },
  entryLanguageButton: { minHeight: 44, borderRadius: 22, backgroundColor: '#F0EDF1', justifyContent: 'center', paddingHorizontal: 14 },
  entryLanguageButtonActive: { backgroundColor: '#3A2F40' },
  entryLanguageText: { color: '#817985', fontSize: 12, fontWeight: '700' },
  entryLanguageTextActive: { color: '#FFFFFF' },
  entryBrand: { alignItems: 'center', marginBottom: 26 },
  entryBrandIcon: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#E5D3AE', alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  entryTitle: { fontSize: 27, fontWeight: '900', color: '#302934', textAlign: 'center' },
  entrySubtitle: { marginTop: 7, fontSize: 14, color: '#918994', textAlign: 'center' },
  entryRoleList: { gap: 12 },
  entryRoleCard: { minHeight: 92, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEAF0', flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 16, gap: 13, shadowColor: '#2E2433', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  entryRoleIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#F7F1E4', alignItems: 'center', justifyContent: 'center' },
  entryRoleText: { flex: 1, alignItems: 'flex-end' },
  entryCardTitle: { fontSize: 16, fontWeight: '800', color: '#403746', textAlign: 'right' },
  entryCardCaption: { marginTop: 5, fontSize: 12, color: '#918994', textAlign: 'right' },
  entryLoginCard: { borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEAF0', padding: 18, alignItems: 'center' },
  entryBackButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 7 },
  entryBackText: { color: '#61566A', fontSize: 13, fontWeight: '700' },
  entryPasswordInput: { width: '100%', height: 52, borderRadius: 14, borderWidth: 1, borderColor: '#EAE5EC', backgroundColor: '#FCFBFD', paddingHorizontal: 14, marginTop: 18, textAlign: 'center', color: '#423747', fontSize: 16 },
  entryError: { width: '100%', marginTop: 10, color: '#B54747', fontSize: 12, textAlign: 'center' },
  entryPrimaryButton: { height: 50, width: '100%', marginTop: 16, borderRadius: 15, backgroundColor: '#3A2F40', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  entryPrimaryButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  entryButtonDisabled: { opacity: 0.55 },
  entrySocialDivider: { width: '100%', marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  entrySocialDividerLine: { flex: 1, height: 1, backgroundColor: '#EAE5EC' },
  entrySocialDividerText: { color: '#918994', fontSize: 11, fontWeight: '700' },
  entryGoogleButton: { height: 50, width: '100%', marginTop: 12, borderRadius: 15, borderWidth: 1, borderColor: '#DDD6E0', backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  entryAppleButton: { height: 50, width: '100%', marginTop: 9, borderRadius: 15, backgroundColor: '#111111', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  entrySocialButtonText: { color: '#423747', fontSize: 14, fontWeight: '800' },
  entryAppleButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  shell: { flex: 1, width: '100%', maxWidth: 1120, alignSelf: 'center', backgroundColor: '#F9F8FA' },
  header: { height: 74, paddingHorizontal: 20, flexDirection: 'row-reverse', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#EEEAF0', backgroundColor: '#FCFBFD' },
  brandMark: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#E5D3AE', alignItems: 'center', justifyContent: 'center' },
  brandName: { flex: 1, textAlign: 'right', fontSize: 20, fontWeight: '800', color: '#302934' },
  headerSearch: { width: 190, height: 42, borderRadius: 14, backgroundColor: '#F2EFF3', flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  headerSearchInput: { flex: 1, textAlign: 'right', fontSize: 13, color: '#342F37' },
  languageSwitch: { flexDirection: 'row', alignItems: 'center', gap: 4, marginHorizontal: 4 },
  languageButton: { minWidth: 32, height: 32, borderRadius: 16, backgroundColor: '#F0EDF1', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  languageButtonActive: { backgroundColor: '#3A2F40' },
  languageText: { fontSize: 10, fontWeight: '800', color: '#817985' },
  languageTextActive: { color: '#FFFFFF' },
  signOutButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F0EDF1', alignItems: 'center', justifyContent: 'center' },
  headerButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1EDF2', alignItems: 'center', justifyContent: 'center' },
  mainScroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 110 },
  contentWide: { paddingHorizontal: 32 },
  notificationPrompt: { width: '100%', marginBottom: 12, borderRadius: 18, backgroundColor: '#FFF9E9', borderWidth: 1, borderColor: '#E5D3AE', padding: 14, flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  notificationPromptIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  notificationPromptText: { flex: 1, alignItems: 'flex-end' },
  notificationPromptTitle: { color: '#423747', fontSize: 14, fontWeight: '800', textAlign: 'right' },
  notificationPromptCaption: { marginTop: 3, color: '#817985', fontSize: 11, textAlign: 'right' },
  notificationEnableButton: { minHeight: 36, borderRadius: 12, backgroundColor: '#3A2F40', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  notificationEnableButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  notificationLaterButton: { minHeight: 36, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  notificationLaterButtonText: { color: '#817985', fontSize: 11, fontWeight: '700' },
  hero: { minHeight: 138, borderRadius: 24, backgroundColor: '#2F2436', padding: 22, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  heroText: { flex: 1, alignItems: 'flex-end' },
  eyebrow: { color: '#CFC1D4', fontSize: 12, marginBottom: 5 },
  heroTitle: { color: '#FFFFFF', fontSize: 27, fontWeight: '800', textAlign: 'right' },
  heroSubtitle: { color: '#D7CEDB', fontSize: 13, marginTop: 7, textAlign: 'right' },
  customerHome: { paddingTop: 18 },
  customerHero: { minHeight: 250, borderRadius: 26, backgroundColor: '#2F2436', alignItems: 'center', justifyContent: 'center', padding: 24 },
  customerHeroIcon: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#E5D3AE', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  customerHeroTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', textAlign: 'center' },
  customerHeroCaption: { color: '#D7CEDB', fontSize: 14, marginTop: 8, textAlign: 'center' },
  customerLocation: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 18 },
  customerLocationText: { color: '#F2EBD9', fontSize: 13, fontWeight: '700' },
  customerBookButton: { height: 54, marginTop: 20, borderRadius: 16, backgroundColor: '#A98E4F', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  customerBookButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  statsRow: { flexDirection: 'row-reverse', gap: 8, marginTop: 12 },
  statCard: { flex: 1, minWidth: 82, height: 118, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEAF0', alignItems: 'flex-end', justifyContent: 'center', padding: 11 },
  statIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statValue: { fontSize: 18, fontWeight: '800', color: '#342D38' },
  statLabel: { marginTop: 2, fontSize: 10, color: '#918994', textAlign: 'right' },
  sectionHeader: { marginTop: 24, marginBottom: 10, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#302934', textAlign: 'right' },
  sectionCaption: { fontSize: 12, color: '#9A939E', marginTop: 3, textAlign: 'right' },
  filters: { flexDirection: 'row-reverse', gap: 6 },
  filterPill: { height: 34, borderRadius: 17, paddingHorizontal: 12, backgroundColor: '#F0EDF1', alignItems: 'center', justifyContent: 'center' },
  filterPillActive: { backgroundColor: '#3B3040' },
  filterText: { fontSize: 12, color: '#817985' },
  filterTextActive: { color: '#FFFFFF', fontWeight: '700' },
  appointmentList: { gap: 8 },
  appointmentCard: { minHeight: 94, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEAF0', padding: 12, flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  timeColumn: { width: 48, alignItems: 'center', gap: 8 },
  appointmentTime: { fontSize: 13, fontWeight: '800', color: '#514557' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusConfirmed: { backgroundColor: '#64B59B' },
  statusPending: { backgroundColor: '#E2A86F' },
  appointmentInfo: { flex: 1, alignItems: 'flex-end' },
  appointmentName: { fontSize: 15, fontWeight: '800', color: '#352F38', textAlign: 'right' },
  appointmentService: { fontSize: 12, color: '#817985', marginTop: 3, textAlign: 'right' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  locationText: { fontSize: 11, color: '#9A939F' },
  emptyState: { height: 150, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyTitle: { color: '#817985' },
  bottomNav: { position: 'absolute', left: 12, right: 12, bottom: 8, height: 78, borderRadius: 24, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECE7EF', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-around', shadowColor: '#2E2433', shadowOpacity: 0.09, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  navItem: { flex: 1, alignItems: 'center', gap: 4 },
  navIconWrap: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  navIconWrapActive: { backgroundColor: '#3A2F40' },
  navLabel: { fontSize: 10, color: '#99919D' },
  navLabelActive: { color: '#3A2F40', fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(38,30,42,0.42)', justifyContent: 'flex-end', alignItems: 'center' },
  modalCard: { width: '100%', maxWidth: 520, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: '#FFFFFF', alignItems: 'center', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 26 },
  modalHandle: { width: 44, height: 5, borderRadius: 3, backgroundColor: '#DDD6DF', marginBottom: 18 },
  modalName: { marginTop: 10, fontSize: 20, fontWeight: '800', color: '#342F38' },
  modalService: { marginTop: 4, fontSize: 13, color: '#928995' },
  modalDetails: { width: '100%', marginTop: 18, borderRadius: 16, backgroundColor: '#F7F4F8', paddingVertical: 8 },
  detailRow: { height: 42, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'flex-start', gap: 10, paddingHorizontal: 16 },
  detailText: { color: '#5D5561', fontSize: 13 },
  modalPrimary: { height: 50, width: '100%', borderRadius: 15, backgroundColor: '#3A2F40', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  modalPrimaryText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  modalSecondary: { height: 42, justifyContent: 'center' },
  modalSecondaryText: { color: '#8E8692' },
  panelTitleRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  panelTitle: { fontSize: 22, fontWeight: '800', color: '#302934', textAlign: 'right' },
  panelCaption: { fontSize: 12, color: '#99919C', marginTop: 4, textAlign: 'right' },
  calendarNavigation: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  calendarArrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEAF0', alignItems: 'center', justifyContent: 'center' },
  weekRow: { height: 94, marginTop: 18, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEAF0', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-around' },
  dayCell: { width: 42, height: 70, borderRadius: 21, alignItems: 'center', justifyContent: 'center', gap: 7 },
  dayCellActive: { backgroundColor: '#3A2F40' },
  dayName: { fontSize: 11, color: '#AAA2AC' },
  dayNameActive: { color: '#DAD2DE' },
  dayDate: { fontSize: 15, fontWeight: '800', color: '#504857' },
  dayDateActive: { color: '#FFFFFF' },
  timeline: { marginTop: 16, gap: 8 },
  timelineRow: { height: 78, flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  timelineTime: { width: 44, fontSize: 12, color: '#918996', textAlign: 'center' },
  timelineLine: { width: 1, height: '100%', backgroundColor: '#DDD6DF' },
  timelineCard: { flex: 1, height: 68, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEAF0', alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 16 },
  timelineName: { fontSize: 14, fontWeight: '800', color: '#403746' },
  timelineService: { fontSize: 12, color: '#958C99', marginTop: 4 },
  clientGrid: { marginTop: 18, flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 },
  clientCard: { width: '48%', maxWidth: 210, height: 180, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#EEEAF0', alignItems: 'center', justifyContent: 'center' },
  clientName: { marginTop: 8, fontSize: 14, fontWeight: '800', color: '#403746' },
  clientPhone: { marginTop: 4, fontSize: 11, color: '#948D98' },
  clientMeta: { marginTop: 8, height: 24, borderRadius: 12, backgroundColor: '#F0EBF1', paddingHorizontal: 10, justifyContent: 'center' },
  clientMetaText: { fontSize: 10, color: '#716676' },
  profileHeader: { height: 118, borderRadius: 20, backgroundColor: '#3A2F40', flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 20, gap: 14 },
  adminContainer: { paddingBottom: 110 },
  adminTitle: { fontSize: 24, fontWeight: '900', color: '#302934', textAlign: 'right' },
  adminDescription: { marginTop: 6, color: '#817985', fontSize: 13, textAlign: 'right' },
  adminSection: { marginTop: 16, padding: 14, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEAF0', gap: 10 },
  adminSectionHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  adminSectionTitle: { fontSize: 16, fontWeight: '800', color: '#423747', textAlign: 'right' },
  adminLanguageBlock: { padding: 10, borderRadius: 14, backgroundColor: '#F7F4F8', gap: 6 },
  adminLanguageTitle: { color: '#796B82', fontSize: 12, fontWeight: '800', textAlign: 'right' },
  adminPassword: { color: '#423747', fontSize: 15, fontWeight: '700', textAlign: 'right' },
  adminItemCard: { padding: 10, borderRadius: 14, backgroundColor: '#F7F4F8', gap: 6 },
  adminInput: { minHeight: 46, borderRadius: 10, borderWidth: 1, borderColor: '#ECE7EF', backgroundColor: '#FFFFFF', paddingHorizontal: 12, textAlign: 'right', color: '#423747', fontSize: 14 },
  adminSmallButton: { minHeight: 38, borderRadius: 12, backgroundColor: '#F1EDF2', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  adminSmallButtonText: { color: '#3A2F40', fontSize: 12, fontWeight: '800' },
  adminRemoveButton: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center', paddingHorizontal: 10 },
  adminRemoveText: { color: '#B54747', fontSize: 12, fontWeight: '700' },
  adminSaveButton: { height: 54, width: '100%', marginTop: 18, borderRadius: 16, backgroundColor: '#3A2F40', alignItems: 'center', justifyContent: 'center' },
  adminError: { marginTop: 12, color: '#B54747', fontSize: 13, textAlign: 'right' },
  adminSuccess: { marginTop: 12, color: '#347A5A', fontSize: 13, fontWeight: '700', textAlign: 'right' },
  profileAvatar: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#E4D1A5', alignItems: 'center', justifyContent: 'center' },
  profileInitials: { fontSize: 28, fontWeight: '900', color: '#44364A' },
  profileName: { color: '#fff', fontSize: 19, fontWeight: '800', textAlign: 'right' },
  settingsCard: { marginTop: 12, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#EEEAF0', paddingHorizontal: 12 },
  settingsRow: { height: 76, flexDirection: 'row-reverse', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: '#F1EDF2' },
  settingsIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1EDF2', alignItems: 'center', justifyContent: 'center' },
  settingsText: { flex: 1, alignItems: 'flex-end' },
  settingsTitle: { fontSize: 14, fontWeight: '800', color: '#453D48' },
  settingsCaption: { fontSize: 11, color: '#9A929E', marginTop: 3 },
  bookingBackdrop: { flex: 1, backgroundColor: 'rgba(38,30,42,0.42)', justifyContent: 'flex-end', alignItems: 'center' },
  bookingCard: { width: '100%', maxWidth: 620, height: '92%', borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: '#FFFFFF', alignItems: 'center', paddingTop: 10 },
  bookingHeader: { height: 54, width: '100%', paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bookingClose: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1EDF2', alignItems: 'center', justifyContent: 'center' },
  bookingTitle: { fontSize: 18, fontWeight: '800', color: '#3A323E', textAlign: 'center' },
  bookingContent: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 36 },
  bookingSection: { width: '100%', marginTop: 18, marginBottom: 9, fontSize: 15, fontWeight: '800', color: '#423747', textAlign: 'right' },
  bookingMonthLabel: { width: '100%', marginBottom: 8, fontSize: 13, fontWeight: '800', color: '#796D7D', textAlign: 'center' },
  bookingDateNavigation: { flexDirection: 'row-reverse', gap: 8, marginBottom: 8 },
  bookingDateNavigationButton: { minHeight: 40, flex: 1, borderRadius: 12, backgroundColor: '#F7F4F8', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 8 },
  bookingDateNavigationText: { color: '#514857', fontSize: 12, fontWeight: '700' },
  bookingDates: { height: 82, borderRadius: 18, backgroundColor: '#F7F4F8', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-around' },
  bookingDay: { width: 44, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 5 },
  bookingDayActive: { backgroundColor: '#3A2F40' },
  bookingDayDisabled: { backgroundColor: '#ECE8ED', opacity: 0.72 },
  bookingDayTextDisabled: { color: '#AAA3AD' },
  bookingDayName: { fontSize: 11, color: '#AAA2AC' },
  bookingDayNameActive: { color: '#DDD5E0' },
  bookingDayDate: { fontSize: 15, fontWeight: '800', color: '#514857' },
  bookingDayDateActive: { color: '#fff' },
  bookingSlots: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  bookingSlot: { width: '23%', minWidth: 72, height: 44, borderRadius: 13, backgroundColor: '#F7F4F8', borderWidth: 1, borderColor: '#ECE7EF', alignItems: 'center', justifyContent: 'center' },
  bookingSlotActive: { backgroundColor: '#A98E4F', borderColor: '#A98E4F' },
  bookingSlotDisabled: { opacity: 0.45 },
  bookingSlotText: { fontSize: 13, fontWeight: '700', color: '#64596A' },
  bookingSlotTextActive: { color: '#fff' },
  bookingSlotTextDisabled: { color: '#AAA2AD', textDecorationLine: 'line-through' },
  bookingOptions: { gap: 8 },
  bookingOption: { height: 56, borderRadius: 14, borderWidth: 1, borderColor: '#ECE7EF', backgroundColor: '#fff', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 },
  bookingOptionActive: { borderColor: '#A98E4F', backgroundColor: '#FFFDF7' },
  bookingOptionText: { fontSize: 14, fontWeight: '800', color: '#4A404F', textAlign: 'right' },
  bookingOptionTextActive: { color: '#3A2F40' },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#C6BEC8' },
  radioActive: { borderColor: '#A98E4F', backgroundColor: '#A98E4F' },
  bookingForm: { borderRadius: 16, backgroundColor: '#F7F4F8', paddingHorizontal: 12 },
  bookingInput: { height: 52, borderBottomWidth: 1, borderBottomColor: '#ECE7EF', textAlign: 'right', color: '#423747', fontSize: 14 },
  bookingConfirm: { height: 54, width: '100%', marginTop: 20, borderRadius: 16, backgroundColor: '#3A2F40', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  bookingConfirmText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  bookingSuccess: { flex: 1, alignItems: 'center', justifyContent: 'center', width: '100%', paddingHorizontal: 24 },
  successIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#62A98F', alignItems: 'center', justifyContent: 'center' },
  successTitle: { marginTop: 14, fontSize: 20, fontWeight: '800', color: '#403746' },
  successText: { marginTop: 7, fontSize: 12, color: '#938A96', textAlign: 'center' },
  smsStatus: { marginTop: 10, fontSize: 12, fontWeight: '700', color: '#6D5A72', textAlign: 'center' },
});
