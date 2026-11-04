import Card from '@/components/Card';
import { data } from '@/constants/data';
import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const DEFAULT_AVATAR = "https://png.pngtree.com/png-vector/20240203/ourlarge/pngtree-3d-user-with-badge-premium-render-illustration-png-image_11593935.png";

const Index = () => {

  const [selectProduct,setSlectProduct] = useState();

  const getsearchedresult = () => {
   const searchedproduct = data.filter(item => item.clientName.toLowerCase().includes(selectProduct.toLowercase()   ))
   return searchedproduct.map(item =>{
    return <Card {...item} />
    })
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        <View style={styles.search}>

          <TextInput style={styles.txtInput}
            placeholder='Search'
          />


        </View>
        {/* Header Card */}
        <View style={styles.headerCard}>
          <Feather name="phone-call" size={20} color="#2B2D42" style={styles.callIcon} />
          <Text style={styles.headerTitle}>חאסקי עבד אלחי ושות</Text>
          <Image style={styles.avatar} source={{ uri: DEFAULT_AVATAR }} />
        </View>

        {/* Dynamic Cards */}
        {data.map((item, index) => (
          <Card key={index} {...item} />
        ))}


      </ScrollView>
    </SafeAreaView>
  );
};

export default Index;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 12,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A202C',
  },
  callIcon: {
    padding: 8,
    backgroundColor: '#EDF2F7',
    borderRadius: 20,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDF2F7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  userInfo: {
    flex: 1,
    alignItems: 'flex-end',
    marginRight: 12,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2D3748',
  },
  subText: {
    fontSize: 13,
    color: '#718096',
    marginTop: 2,
  },
  timeText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#A0AEC0',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F7FAFC',
  },
  search: {
    width: "90%",
    height: 44,
    borderWidth: 1,
    alignSelf: 'center',
    borderRadius: 20,
    justifyContent: 'center'
  }
});