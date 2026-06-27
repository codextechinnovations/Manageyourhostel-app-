import { View, TouchableOpacity, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { PRIMARY_GRADIENT } from "../helper/color";

export default function BottomBar({ active, onChange }) {
  const navigation = useNavigation();

  const tabs = [
    { key: "Dashboard", icon: "home", label: "Dashboard", navigate: "Dashboard" },
    { key: "Tenants", icon: "people", label: "Tenants", navigate: "Tenents" },
    { key: "Rooms", icon: "business", label: "Rooms", navigate: "Room" },
    { key: "Payments", icon: "card", label: "Payments", navigate: "Payment" },
    { key: "SendNotice", icon: "receipt", label: "Notice Board", navigate: "SendNotice" },
  ];

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        {tabs.map((tab) => {
          const isActive = active === tab.key;

          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tab}
              onPress={() => {
                navigation.navigate(tab.navigate);
                onChange?.(tab.key);
              }}
            >
              {isActive ? (
                <LinearGradient
                  colors={PRIMARY_GRADIENT}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.iconBox}
                >
                  <Ionicons name={tab.icon} size={20} color="#fff" />
                </LinearGradient>
              ) : (
                <View style={styles.iconBox}>
                  <Ionicons name={tab.icon} size={20} color="#64748B" />
                </View>
              )}

              <Text
                style={[
                  styles.label,
                  isActive && styles.activeLabel,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({

  wrapper:{
    backgroundColor:"#F1F5F9",
  },

  container: {
    flexDirection: "row",
    height: 72,
    marginHorizontal: 14,
    backgroundColor: "#fff",
    borderRadius: 18,
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    justifyContent: "space-around",
    alignItems: "center",
  },

  tab: {
    alignItems: "center",
    justifyContent: "center",
  },

  iconBox:{
    width:36,
    height:36,
    borderRadius:10,
    alignItems:"center",
    justifyContent:"center"
  },

  activeIconBox:{
    backgroundColor:"#0c2461"
  },

  label:{
    fontSize:10,
    color:"#64748B",
    marginTop:3,
    fontFamily:'Poppins_400Regular'
  },

  activeLabel:{
    color:"#0c2461",
    fontWeight:"600"
  }

});
