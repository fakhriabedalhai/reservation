import { useRouter } from 'expo-router';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type CardProps = {
  numberphone: string;
  clientName: string;
  address: string;
  issue: string;
  image: string;
  time?: string;
  date?: string;
};

const Card = (props: CardProps) => {
  const navigation = useRouter();

  const pressCard = () => {
    const dataStr = JSON.stringify(props);
    navigation.push({
      pathname: "/Page2",
      params: { data: dataStr },
    });
  };

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={pressCard}
      activeOpacity={0.7}
    >
      <Image style={styles.image} source={{ uri: props.image }} />

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.clientName} numberOfLines={1}>{props.clientName}</Text>
          <Text style={styles.time}>{props.time}</Text>
        </View>
       <Text> {props.numberphone}</Text>
        <Text style={styles.address} numberOfLines={1}>{props.address}</Text>
        <Text style={styles.date}>{props.date}</Text>
      </View>
    </TouchableOpacity>
  );
};

export default Card;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginVertical: 6,
    marginHorizontal: 16,
    alignItems: 'center',
    // Border & Subtle Shadows
    borderWidth: 1,
    borderColor: '#EDF2F7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  image: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: '#F7FAFC',
  },
  content: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A202C',
    flex: 1,
    marginRight: 8,
  },
  time: {
    fontSize: 12,
    fontWeight: '500',
    color: '#319795',
  },
  address: {
    fontSize: 14,
    color: '#4A5568',
    marginBottom: 2,
  },
  date: {
    fontSize: 12,
    color: '#A0AEC0',
  },
});