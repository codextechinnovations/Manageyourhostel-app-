import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../../firebase"
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";

export default function SupportChat({ navigation }) {
  const [activeTab, setActiveTab] = useState("Support");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const flatListRef = useRef();

  // 🔥 TEMP USER ID (replace later with real user id)
  const chatId = "user_1";

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  /* 🔄 REAL-TIME LISTENER */
  useEffect(() => {
    const q = query(
      collection(db, "supportChats", chatId, "messages"),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setMessages(msgs);

      // auto scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });

    return unsubscribe;
  }, []);

  /* 📤 SEND MESSAGE */
  const sendMessage = async () => {
    if (!message.trim()) return;

    try {
      await addDoc(
        collection(db, "supportChats", chatId, "messages"),
        {
          text: message,
          sender: "user",
          createdAt: serverTimestamp(),
        }
      );

      setMessage("");
    } catch (err) {
      console.log(err);
    }
  };

  /* 💬 RENDER MESSAGE */
  const renderItem = ({ item }) => {
    const isUser = item.sender === "user";

    return (
      <View
        style={[
          styles.msgContainer,
          isUser ? styles.userMsg : styles.agentMsg,
        ]}
      >
        <Text style={isUser ? styles.userText : styles.agentText}>
          {item.text}
        </Text>

        {/* TIME (optional safe render) */}
        {item.createdAt?.seconds && (
          <Text style={styles.timeText}>
            {new Date(item.createdAt.seconds * 1000).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        )}
      </View>
    );
  };

  return (
    <AppLayout
      title="Chat with Agent"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* CHAT LIST */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 12 }}
          showsVerticalScrollIndicator={false}
        />

        {/* INPUT BAR */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Type your message..."
            value={message}
            onChangeText={setMessage}
            multiline
          />

          <TouchableOpacity onPress={sendMessage} activeOpacity={0.8}>
            <LinearGradient
              colors={PRIMARY_GRADIENT}
              style={styles.sendBtn}
            >
              <Ionicons name="send" size={18} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </AppLayout>
  );
}

/* 🎨 STYLES */
const styles = StyleSheet.create({
  msgContainer: {
    padding: 10,
    marginVertical: 6,
    borderRadius: 12,
    maxWidth: "75%",
  },

  userMsg: {
    alignSelf: "flex-end",
    backgroundColor: "#0c2461",
  },

  agentMsg: {
    alignSelf: "flex-start",
    backgroundColor: "#E5E7EB",
  },

  userText: {
    color: "#fff",
  },

  agentText: {
    color: "#111",
  },

  timeText: {
    fontSize: 10,
    color: "#9CA3AF",
    marginTop: 4,
    alignSelf: "flex-end",
  },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderTopWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#fff",
  },

  input: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxHeight: 100,
  },

  sendBtn: {
    marginLeft: 8,
    padding: 12,
    borderRadius: 20,
  },
});