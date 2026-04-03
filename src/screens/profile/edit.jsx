import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";

export default function EditPGScreen({ navigation, route }) {
  const pg = route?.params?.pg;

  const [form, setForm] = useState({
    name: "",
    address: "",
    totalRooms: "",
  });

  useEffect(() => {
    if (pg) {
      setForm({
        name: pg.name || "",
        address: pg.address || "",
        totalRooms: String(pg.totalRooms || ""),
      });
    }
  }, [pg]);

  /* SAVE */
  const handleSave = async () => {
    try {
      const pgsData = await AsyncStorage.getItem("pgs");
      let parsed = JSON.parse(pgsData);

      // update selected PG
      const updatedPGs = parsed.map((item) => {
        if (item._id === pg._id) {
          return {
            ...item,
            name: form.name,
            address: form.address,
            totalRooms: Number(form.totalRooms),
          };
        }
        return item;
      });

      await AsyncStorage.setItem("pgs", JSON.stringify(updatedPGs));

      Alert.alert("Success", "PG updated successfully");

      navigation.goBack();
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Something went wrong");
    }
  };

  return (
    <AppLayout
      title="Edit PG"
      showBack={true}
      navigation={navigation}
    >
      <ScrollView style={styles.container}>

        {/* NAME */}
        <Text style={styles.label}>PG Name</Text>
        <TextInput
          style={styles.input}
          value={form.name}
          onChangeText={(t) => setForm({ ...form, name: t })}
        />

        {/* ADDRESS */}
        <Text style={styles.label}>Address</Text>
        <TextInput
          style={[styles.input, { height: 100 }]}
          multiline
          value={form.address}
          onChangeText={(t) => setForm({ ...form, address: t })}
        />

        {/* ROOMS */}
        <Text style={styles.label}>Total Rooms</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={form.totalRooms}
          onChangeText={(t) => setForm({ ...form, totalRooms: t })}
        />

        {/* SAVE BUTTON */}
        <TouchableOpacity onPress={handleSave} activeOpacity={0.9}>
          <LinearGradient colors={PRIMARY_GRADIENT} style={styles.btn}>
            <Text style={styles.btnText}>Save Changes</Text>
          </LinearGradient>
        </TouchableOpacity>

      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },

  label: {
    marginTop: 14,
    marginBottom: 6,
    fontWeight: "600",
  },

  input: {
    backgroundColor: "#F3F4F6",
    padding: 12,
    borderRadius: 12,
  },

  btn: {
    padding: 14,
    borderRadius: 14,
    marginTop: 24,
    alignItems: "center",
  },

  btnText: {
    color: "#fff",
    fontWeight: "600",
  },
});