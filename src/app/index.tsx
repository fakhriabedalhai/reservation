import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { copy, Language } from '@/constants/i18n';

type Tab = 'home' | 'calendar' | 'clients' | 'profile';

type Appointment = {
  id: number;
  clientName: string;
  numberphone: string;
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
  { key: 'clients', label: 'לקוחות', icon: 'users' },
  { key: 'profile', label: 'פרופיל', icon: 'user' },
];

const bookingDates = [
  { day: 'א', date: '14' }, { day: 'ב', date: '15' }, { day: 'ג', date: '16' },
  { day: 'ד', date: '17' }, { day: 'ה', date: '18' }, { day: 'ו', date: '19' }, { day: 'ש', date: '20' },
];

const bookingSlots = [
  '08:30', '09:00', '09:30', '10:00', '10:30', '11:00',
  '11:30', '12:00', '12:30', '13:00', '13:30', '14:00',
  '14:30', '15:00', '15:30', '16:00', '16:30', '17:00',
];

const bookingServices = ['ייעוץ חשבונאי', 'הכנת דוחות', 'פגישת מעקב חשבונאית'];
const bookingProviders = [
  { name: 'תאמר עבד אלחי', phone: '050-6863600' },
  { name: 'איהאב חאסקיה', phone: '050-5965242' },
  { name: 'נור אבו ראדי', phone: '052-6031972' },
  { name: 'מוהנד חאסקיה', phone: '052-3080365' },
];

export default function Index() {
  const { width } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [language, setLanguage] = useState<Language>('he');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'pending'>('all');
  const [selectedClient, setSelectedClient] = useState<Appointment | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(2);
  const [selectedTime, setSelectedTime] = useState('10:00');
  const [selectedProvider, setSelectedProvider] = useState(0);
  const [selectedService, setSelectedService] = useState(0);
  const [bookingName, setBookingName] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [smsStatus, setSmsStatus] = useState<'idle' | 'sending' | 'sent' | 'failed' | 'not_configured'>('idle');

  const filteredAppointments = useMemo(() => appointments.filter((item) => {
    const matchesSearch = `${item.clientName} ${item.numberphone} ${item.service}`.includes(search);
    const matchesFilter = filter === 'all' || item.status === filter;
    return matchesSearch && matchesFilter;
  }), [appointments, search, filter]);

  const openAppointment = (item: Appointment) => setSelectedClient(item);

  const openCalendar = () => {
    setSmsStatus('idle');
    setBookingConfirmed(false);
    setBookingName(bookingProviders[selectedProvider].name);
    setBookingPhone(bookingProviders[selectedProvider].phone);
    setBookingOpen(true);
  };

  return (
    <SafeAreaView style={[styles.safe, { direction: language === 'en' ? 'ltr' : 'rtl' }]}>
      <View style={styles.shell}>
        <Header activeTab={activeTab} onSearch={setSearch} language={language} onLanguageChange={setLanguage} />

        <ScrollView
          style={styles.mainScroll}
          contentContainerStyle={[styles.content, width > 900 && styles.contentWide]}
          showsVerticalScrollIndicator={false}>
          {activeTab === 'home' && (
            <>
              <View style={styles.hero}>
                <View style={styles.heroText}>
                  <Text style={styles.eyebrow}>{copy[language].eyebrow}</Text>
                  <Text style={styles.heroTitle}>{copy[language].goodMorning}, תאמר</Text>
                  <Text style={styles.heroSubtitle}>{copy[language].heroSubtitle}</Text>
                </View>
                <Pressable style={styles.primaryButton} onPress={openCalendar}>
                  <Feather name="plus" size={18} color="#fff" />
                  <Text style={styles.primaryButtonText}>{copy[language].newAppointment}</Text>
                </Pressable>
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

          {activeTab === 'calendar' && <CalendarPanel onNew={openCalendar} language={language} appointments={appointments} />}
          {activeTab === 'clients' && (
            <ClientsPanel search={search} appointments={appointments} onSelect={openAppointment} language={language} />
          )}
          {activeTab === 'profile' && <ProfilePanel language={language} />}
        </ScrollView>

        <View style={styles.bottomNav}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.key}
              style={styles.navItem}
              onPress={() => setActiveTab(tab.key)}>
              <View style={[styles.navIconWrap, activeTab === tab.key && styles.navIconWrapActive]}>
                <Feather name={tab.icon} size={20} color={activeTab === tab.key ? '#FFFFFF' : '#8E8794'} />
              </View>
              <Text style={[styles.navLabel, activeTab === tab.key && styles.navLabelActive]}>
                {tab.key === 'home' ? copy[language].home : tab.key === 'calendar' ? copy[language].calendar : tab.key === 'clients' ? copy[language].clients : copy[language].profile}
              </Text>
            </Pressable>
          ))}
        </View>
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
                <Text style={styles.bookingSection}>{copy[language].chooseDate}</Text>
                <View style={styles.bookingDates}>
                  {bookingDates.map((item, index) => (
                    <Pressable
                      key={item.date}
                      onPress={() => {
                        setSelectedDate(index);
                        if (index === 5 || index === 6) {
                          const [hours, minutes] = selectedTime.split(':').map(Number);
                          const value = hours * 60 + minutes;
                          if (value >= 660 && value <= 960) setSelectedTime('10:30');
                        }
                      }}
                      style={[styles.bookingDay, selectedDate === index && styles.bookingDayActive]}>
                      <Text style={[styles.bookingDayName, selectedDate === index && styles.bookingDayNameActive]}>{item.day}</Text>
                      <Text style={[styles.bookingDayDate, selectedDate === index && styles.bookingDayDateActive]}>{item.date}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.bookingSection}>{copy[language].chooseTime}</Text>
                <View style={styles.bookingSlots}>
                  {bookingSlots.map((slot) => {
                    const blocked = (selectedDate === 5 || selectedDate === 6) &&
                      (() => {
                        const [hours, minutes] = slot.split(':').map(Number);
                        const value = hours * 60 + minutes;
                        return value >= 660 && value <= 960;
                      })();
                    return (
                      <Pressable
                        key={slot}
                        disabled={blocked}
                        onPress={() => setSelectedTime(slot)}
                        style={[
                          styles.bookingSlot,
                          selectedTime === slot && styles.bookingSlotActive,
                          blocked && styles.bookingSlotDisabled,
                        ]}>
                        <Text style={[
                          styles.bookingSlotText,
                          selectedTime === slot && styles.bookingSlotTextActive,
                          blocked && styles.bookingSlotTextDisabled,
                        ]}>{slot}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.bookingSection}>{copy[language].chooseProvider}</Text>
                <View style={styles.bookingOptions}>
                  {bookingProviders.map((provider, index) => (
                    <Pressable
                      key={provider.name}
                      onPress={() => {
                        setSelectedProvider(index);
                        setBookingName(provider.name);
                        setBookingPhone(provider.phone);
                      }}
                      style={[styles.bookingOption, selectedProvider === index && styles.bookingOptionActive]}>
                      <Text style={[styles.bookingOptionText, selectedProvider === index && styles.bookingOptionTextActive]}>{provider.name}</Text>
                      <View style={[styles.radio, selectedProvider === index && styles.radioActive]} />
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.bookingSection}>{copy[language].chooseService}</Text>
                <View style={styles.bookingOptions}>
                  {bookingServices.map((service, index) => (
                    <Pressable
                      key={service}
                      onPress={() => setSelectedService(index)}
                      style={[styles.bookingOption, selectedService === index && styles.bookingOptionActive]}>
                      <Text style={[styles.bookingOptionText, selectedService === index && styles.bookingOptionTextActive]}>{service}</Text>
                      <View style={[styles.radio, selectedService === index && styles.radioActive]} />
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
                </View>

                <Pressable
                  style={styles.bookingConfirm}
                  onPress={async () => {
                    const blocked = (selectedDate === 5 || selectedDate === 6) &&
                      (() => {
                        const [hours, minutes] = selectedTime.split(':').map(Number);
                        const value = hours * 60 + minutes;
                        return value >= 660 && value <= 960;
                      })();
                    if (blocked) return;
                    if (!bookingPhone.trim()) {
                      setAppointments((current) => [
                        ...current,
                        {
                          id: Date.now(),
                          clientName: bookingName.trim() || copy[language].fullName,
                          numberphone: '—',
                          service: bookingServices[selectedService],
                          address: 'טירה',
                          time: selectedTime,
                          date: `${bookingDates[selectedDate].date} דצמבר`,
                          status: 'pending',
                        },
                      ]);
                      setSmsStatus('failed');
                      setBookingConfirmed(true);
                      return;
                    }
                    setAppointments((current) => [
                      ...current,
                      {
                        id: Date.now(),
                        clientName: bookingName.trim() || copy[language].fullName,
                        numberphone: bookingPhone.trim() || '—',
                        service: bookingServices[selectedService],
                        address: 'טירה',
                        time: selectedTime,
                        date: `${bookingDates[selectedDate].date} דצמבר`,
                        status: 'pending',
                      },
                    ]);
                    setSmsStatus('sending');
                    setBookingConfirmed(true);
                    const apiUrl = process.env.EXPO_PUBLIC_SMS_API_URL
                      ? `${process.env.EXPO_PUBLIC_SMS_API_URL}/send-sms`
                      : '/send-sms';
                    try {
                      const response = await fetch(apiUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          to: bookingPhone,
                          name: bookingName.trim(),
                          date: `${bookingDates[selectedDate].date} דצמבר`,
                          time: selectedTime,
                          service: bookingServices[selectedService],
                        }),
                      });
                      if (response.status === 503) {
                        setSmsStatus('not_configured');
                      } else if (!response.ok) {
                        setSmsStatus('failed');
                      } else {
                        setSmsStatus('sent');
                      }
                    } catch {
                      setSmsStatus('failed');
                    }
                  }}>
                  <Text style={styles.bookingConfirmText}>{copy[language].confirmAppointment}</Text>
                  <Feather name="check" size={18} color="#fff" />
                </Pressable>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Header({ activeTab, onSearch, language, onLanguageChange }: { activeTab: Tab; onSearch: (value: string) => void; language: Language; onLanguageChange: (language: Language) => void }) {
  const title = activeTab === 'home' ? 'לוז' : activeTab === 'calendar' ? copy[language].calendar : activeTab === 'clients' ? copy[language].clients : copy[language].profile;
  return (
    <View style={styles.header}>
      <View style={styles.brandMark}><Feather name="sun" size={20} color="#32253D" /></View>
      <Text style={styles.brandName}>{title}</Text>
      {activeTab === 'home' ? (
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

function CalendarPanel({ onNew, language, appointments }: { onNew: () => void; language: Language; appointments: Appointment[] }) {
  const days = [
    { day: 'א', date: '14' }, { day: 'ב', date: '15' }, { day: 'ג', date: '16' },
    { day: 'ד', date: '17' }, { day: 'ה', date: '18' }, { day: 'ו', date: '19' }, { day: 'ש', date: '20' },
  ];
  return (
    <View>
      <View style={styles.panelTitleRow}>
        <View><Text style={styles.panelTitle}>{copy[language].december}</Text><Text style={styles.panelCaption}>{copy[language].today}</Text></View>
        <Pressable style={styles.roundButton} onPress={onNew}><Feather name="plus" size={20} color="#fff" /></Pressable>
      </View>
      <View style={styles.weekRow}>
        {days.map((item, index) => (
          <View key={item.date} style={[styles.dayCell, index === 2 && styles.dayCellActive]}>
            <Text style={[styles.dayName, index === 2 && styles.dayNameActive]}>{item.day}</Text>
            <Text style={[styles.dayDate, index === 2 && styles.dayDateActive]}>{item.date}</Text>
          </View>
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

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F1F5' },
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
  headerButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1EDF2', alignItems: 'center', justifyContent: 'center' },
  mainScroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 110 },
  contentWide: { paddingHorizontal: 32 },
  hero: { minHeight: 138, borderRadius: 24, backgroundColor: '#2F2436', padding: 22, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  heroText: { flex: 1, alignItems: 'flex-end' },
  eyebrow: { color: '#CFC1D4', fontSize: 12, marginBottom: 5 },
  heroTitle: { color: '#FFFFFF', fontSize: 27, fontWeight: '800', textAlign: 'right' },
  heroSubtitle: { color: '#D7CEDB', fontSize: 13, marginTop: 7, textAlign: 'right' },
  primaryButton: { height: 48, borderRadius: 15, paddingHorizontal: 16, backgroundColor: '#A98E4F', flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 12 },
  primaryButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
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
  navItem: { width: 72, alignItems: 'center', gap: 4 },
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
  roundButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#3A2F40', alignItems: 'center', justifyContent: 'center' },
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
  bookingDates: { height: 82, borderRadius: 18, backgroundColor: '#F7F4F8', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-around' },
  bookingDay: { width: 44, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 5 },
  bookingDayActive: { backgroundColor: '#3A2F40' },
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
