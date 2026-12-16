import Feather from '@expo/vector-icons/Feather';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { copy, Language } from '@/constants/i18n';

const dates = [
  { day: 'א', date: '14' }, { day: 'ב', date: '15' }, { day: 'ג', date: '16' },
  { day: 'ד', date: '17' }, { day: 'ה', date: '18' }, { day: 'ו', date: '19' }, { day: 'ש', date: '20' },
];

const slots = [
  '08:30', '09:00', '09:30', '10:00', '10:30', '11:00',
  '11:30', '12:00', '12:30', '13:30', '14:00', '14:30',
];

const services = [
  { name: 'ייעוץ ראשוני', duration: '30 דק׳', price: '₪250' },
  { name: 'טיפול מקצועי', duration: '60 דק׳', price: '₪420' },
  { name: 'פגישת מעקב', duration: '45 דק׳', price: '₪320' },
];

const serviceNames = {
  he: ['ייעוץ ראשוני', 'טיפול מקצועי', 'פגישת מעקב'],
  en: ['Initial consultation', 'Professional treatment', 'Follow-up meeting'],
  ar: ['استشارة أولية', 'علاج مهني', 'اجتماع متابعة'],
};

const providerRoles = {
  he: ['מנהל ומייעץ', 'מטפלת מקצועית', 'יועץ בכיר'],
  en: ['Manager & advisor', 'Professional therapist', 'Senior advisor'],
  ar: ['مدير ومستشار', 'معالج محترف', 'مستشار أول'],
};

const providers = [
  { name: 'יוסי כהן', role: 'מנהל ומייעץ', initials: 'י' },
  { name: 'מאיה לוי', role: 'מטפלת מקצועית', initials: 'מ' },
  { name: 'אורי חדד', role: 'יועץ בכיר', initials: 'א' },
];

export default function Page2() {
  const router = useRouter();
  const params = useLocalSearchParams<{ language?: string }>();
  const initialLanguage = params.language === 'en' || params.language === 'ar' ? params.language : 'he';
  const [selectedDate, setSelectedDate] = useState(2);
  const [selectedTime, setSelectedTime] = useState('10:00');
  const [selectedService, setSelectedService] = useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [selectedProvider, setSelectedProvider] = useState(0);

  const confirm = () => setConfirmed(true);

  return (
    <SafeAreaView style={[styles.safe, { direction: language === 'en' ? 'ltr' : 'rtl' }]}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Feather name="arrow-right" size={20} color="#4A404F" />
        </Pressable>
        <Text style={styles.headerTitle}>{copy[language].bookingTitle}</Text>
        <View style={styles.languageSwitch}>
          {(['he', 'en', 'ar'] as Language[]).map((item) => (
            <Pressable
              key={item}
              onPress={() => setLanguage(item)}
              style={[styles.languageButton, language === item && styles.languageButtonActive]}>
              <Text style={[styles.languageText, language === item && styles.languageTextActive]}>
                {item === 'he' ? 'ע׳' : item === 'en' ? 'EN' : 'ع'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.stepRow}>
          <View style={[styles.step, styles.stepActive]}><Text style={styles.stepNumberActive}>1</Text></View>
          <View style={styles.stepLine} />
          <View style={styles.step}><Text style={styles.stepNumber}>2</Text></View>
          <View style={styles.stepLine} />
          <View style={styles.step}><Text style={styles.stepNumber}>3</Text></View>
        </View>

        <Text style={styles.sectionTitle}>{copy[language].chooseDate}</Text>
        <View style={styles.monthHeader}>
          <Pressable style={styles.monthButton}><Feather name="chevron-right" size={18} color="#746A79" /></Pressable>
          <Text style={styles.monthTitle}>{copy[language].december}</Text>
          <Pressable style={styles.monthButton}><Feather name="chevron-left" size={18} color="#746A79" /></Pressable>
        </View>
        <View style={styles.weekRow}>
          {dates.map((item, index) => (
            <Pressable
              key={item.date}
              onPress={() => setSelectedDate(index)}
              style={[styles.dayCell, selectedDate === index && styles.dayCellActive]}>
              <Text style={[styles.dayName, selectedDate === index && styles.dayNameActive]}>{item.day}</Text>
              <Text style={[styles.dayDate, selectedDate === index && styles.dayDateActive]}>{item.date}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>{copy[language].chooseTime}</Text>
        <View style={styles.slotsGrid}>
          {slots.map((slot) => (
            <Pressable
              key={slot}
              onPress={() => setSelectedTime(slot)}
              style={[styles.slot, selectedTime === slot && styles.slotActive]}>
              <Text style={[styles.slotText, selectedTime === slot && styles.slotTextActive]}>{slot}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>{copy[language].chooseProvider}</Text>
        <View style={styles.providers}>
          {providers.map((provider, index) => (
            <Pressable
              key={provider.name}
              onPress={() => setSelectedProvider(index)}
              style={[styles.providerCard, selectedProvider === index && styles.providerCardActive]}>
              <View style={styles.providerAvatar}><Text style={styles.providerInitials}>{provider.initials}</Text></View>
              <View style={styles.providerText}>
                <Text style={styles.providerName}>{provider.name}</Text>
                <Text style={styles.providerRole}>{providerRoles[language][index]}</Text>
              </View>
              <View style={[styles.radio, selectedProvider === index && styles.radioActive]} />
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>{copy[language].chooseService}</Text>
        <View style={styles.services}>
          {services.map((service, index) => (
            <Pressable
              key={service.name}
              onPress={() => setSelectedService(index)}
              style={[styles.serviceCard, selectedService === index && styles.serviceCardActive]}>
              <View style={[styles.radio, selectedService === index && styles.radioActive]} />
              <View style={styles.serviceText}>
                <Text style={styles.serviceName}>{serviceNames[language][index]}</Text>
                <Text style={styles.serviceMeta}>{service.duration}</Text>
              </View>
              <Text style={styles.servicePrice}>{service.price}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>{copy[language].clientDetails}</Text>
        <View style={styles.formCard}>
          <TextInput value={name} onChangeText={setName} placeholder={copy[language].fullName} placeholderTextColor="#AAA2AD" style={styles.input} />
          <TextInput value={phone} onChangeText={setPhone} placeholder={copy[language].phoneNumber} placeholderTextColor="#AAA2AD" style={styles.input} keyboardType="phone-pad" />
        </View>

        <Pressable style={styles.confirmButton} onPress={confirm}>
          <Text style={styles.confirmText}>{copy[language].confirmAppointment}</Text>
          <Feather name="check" size={18} color="#fff" />
        </Pressable>
      </ScrollView>

      <Modal visible={confirmed} transparent animationType="fade" onRequestClose={() => setConfirmed(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.successIcon}><Feather name="check" size={30} color="#fff" /></View>
            <Text style={styles.successTitle}>{copy[language].successTitle}</Text>
            <Text style={styles.successText}>{copy[language].successText}</Text>
            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>{serviceNames[language][selectedService]}</Text>
              <Text style={styles.summaryMeta}>{copy[language].eyebrow} · {selectedTime}</Text>
            </View>
            <Pressable
              style={styles.modalButton}
              onPress={() => {
                setConfirmed(false);
                router.back();
              }}>
              <Text style={styles.modalButtonText}>{copy[language].backToDashboard}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8F6F9' },
  header: { height: 68, borderBottomWidth: 1, borderBottomColor: '#ECE7EF', backgroundColor: '#FCFBFD', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1EDF2', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#3A323E', textAlign: 'center' },
  languageSwitch: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  languageButton: { minWidth: 30, height: 30, borderRadius: 15, backgroundColor: '#F0ECF2', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  languageButtonActive: { backgroundColor: '#3A2F40' },
  languageText: { fontSize: 9, fontWeight: '800', color: '#817985' },
  languageTextActive: { color: '#fff' },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 18, paddingBottom: 40 },
  stepRow: { height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  step: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#EAE5EC', alignItems: 'center', justifyContent: 'center' },
  stepActive: { backgroundColor: '#3A2F40' },
  stepNumber: { color: '#918895', fontSize: 12, fontWeight: '800' },
  stepNumberActive: { color: '#fff', fontSize: 12, fontWeight: '800' },
  stepLine: { width: 50, height: 1, backgroundColor: '#DAD3DD' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#423747', textAlign: 'right', marginBottom: 10 },
  monthHeader: { height: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  monthTitle: { fontSize: 15, fontWeight: '800', color: '#514654' },
  monthButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F0ECF2', alignItems: 'center', justifyContent: 'center' },
  weekRow: { height: 86, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ECE7EF', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-around' },
  dayCell: { width: 44, height: 66, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 6 },
  dayCellActive: { backgroundColor: '#3A2F40' },
  dayName: { fontSize: 11, color: '#AAA2AC' },
  dayNameActive: { color: '#DDD5E0' },
  dayDate: { fontSize: 15, fontWeight: '800', color: '#514857' },
  dayDateActive: { color: '#fff' },
  slotsGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  slot: { width: '23%', minWidth: 72, height: 46, borderRadius: 13, backgroundColor: '#fff', borderWidth: 1, borderColor: '#EAE5EC', alignItems: 'center', justifyContent: 'center' },
  slotActive: { backgroundColor: '#A98E4F', borderColor: '#A98E4F' },
  slotText: { fontSize: 13, fontWeight: '700', color: '#64596A' },
  slotTextActive: { color: '#fff' },
  providers: { flexDirection: 'row-reverse', gap: 8 },
  providerCard: { flex: 1, minWidth: 155, height: 82, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ECE7EF', flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 10 },
  providerCardActive: { borderColor: '#A98E4F', backgroundColor: '#FFFDF7' },
  providerAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#E5D3AE', alignItems: 'center', justifyContent: 'center' },
  providerInitials: { fontSize: 16, fontWeight: '900', color: '#44364A' },
  providerText: { flex: 1, alignItems: 'flex-end', marginHorizontal: 8 },
  providerName: { fontSize: 12, fontWeight: '800', color: '#4A404F', textAlign: 'right' },
  providerRole: { marginTop: 4, fontSize: 9, color: '#9A929D', textAlign: 'right' },
  services: { gap: 8 },
  serviceCard: { height: 72, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ECE7EF', flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 14 },
  serviceCardActive: { borderColor: '#A98E4F', backgroundColor: '#FFFDF7' },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#C6BEC8' },
  radioActive: { borderColor: '#A98E4F', backgroundColor: '#A98E4F' },
  serviceText: { flex: 1, alignItems: 'flex-end', marginRight: 12 },
  serviceName: { fontSize: 14, fontWeight: '800', color: '#4A404F' },
  serviceMeta: { fontSize: 11, color: '#9A929D', marginTop: 4 },
  servicePrice: { fontSize: 14, fontWeight: '800', color: '#6D5A72', marginRight: 10 },
  formCard: { borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ECE7EF', paddingHorizontal: 12 },
  input: { height: 52, borderBottomWidth: 1, borderBottomColor: '#F0EDF1', textAlign: 'right', color: '#423747', fontSize: 14 },
  confirmButton: { height: 54, marginTop: 20, borderRadius: 16, backgroundColor: '#3A2F40', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  confirmText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(45,37,48,0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 420, borderRadius: 28, backgroundColor: '#fff', alignItems: 'center', padding: 24 },
  successIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#62A98F', alignItems: 'center', justifyContent: 'center' },
  successTitle: { marginTop: 14, fontSize: 20, fontWeight: '800', color: '#403746' },
  successText: { marginTop: 7, fontSize: 12, color: '#938A96', textAlign: 'center' },
  summary: { width: '100%', height: 76, marginTop: 18, borderRadius: 16, backgroundColor: '#F7F4F8', alignItems: 'center', justifyContent: 'center' },
  summaryTitle: { fontSize: 14, fontWeight: '800', color: '#4A404F' },
  summaryMeta: { marginTop: 5, fontSize: 12, color: '#918895' },
  modalButton: { height: 50, width: '100%', borderRadius: 15, backgroundColor: '#3A2F40', alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  modalButtonText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
