import { useLocalSearchParams } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'

const Page2 = () => {

    const params = useLocalSearchParams()
    const prodData = JSON.parse(params.data)
  return (
    <View style={styles.container}>
        
      <Text>{prodData.clientName}</Text>
    </View>
  )
}

export default Page2

const styles = StyleSheet.create({
    container:{
        flex:1,
        backgroundColor: "white",
      marginLeft:5,
      marginRight:5,
      justifyContent:'center'
    }
})