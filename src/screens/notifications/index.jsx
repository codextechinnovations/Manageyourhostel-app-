import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    TouchableOpacity,
    RefreshControl,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import AppLayout from "../../layout/AppLayout";
import { safeParse } from "../../helper/safeParse";
import { db } from "../../../firebase";

import {
    collection,
    query,
    where,
    onSnapshot,
    orderBy,
    doc,
    updateDoc,
    deleteDoc,
    getDocs,
} from "firebase/firestore";

import * as Haptics from "expo-haptics";
import { Swipeable } from "react-native-gesture-handler";

export default function NotificationScreen({ navigation }) {
    const [notifications, setNotifications] = useState([]);
    const [ownerId, setOwnerId] = useState(null);
    const [activeTab, setActiveTab] = useState("Notifications");
    const [refreshing, setRefreshing] = useState(false);

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        navigation.navigate(tab);
    };

    /* 🔥 LOAD OWNER */
    const loadOwner = async () => {
        const owner = await AsyncStorage.getItem("owner");
        if (owner) {
            const parsed = safeParse(owner, null);
            setOwnerId(parsed?.id || null);
        }
    };

    useEffect(() => {
        loadOwner();
    }, []);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadOwner();
        setRefreshing(false);
    };

    /* 🔥 FETCH NOTIFICATIONS */
    useEffect(() => {
        if (!ownerId) return;

        let isFirstLoad = true;

        const q = query(
            collection(db, "notifications"),
            where("userId", "==", ownerId),
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            }));

            // 🔥 Vibrate on new notification
            if (!isFirstLoad && snapshot.docChanges().length > 0) {
                Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Success
                );
            }

            isFirstLoad = false;

            setNotifications(data);
        });

        return unsubscribe;
    }, [ownerId]);

    /* 🔥 MARK AS READ */
    const markAsRead = async (id) => {
        await updateDoc(doc(db, "notifications", id), {
            read: true,
        });
    };

    /* 🔥 DELETE SINGLE */
    const deleteOne = async (id) => {
        await deleteDoc(doc(db, "notifications", id));
    };

    /* 🔥 DELETE ALL */
    const deleteAll = async () => {
        const snapshot = await getDocs(
            query(
                collection(db, "notifications"),
                where("userId", "==", ownerId)
            )
        );

        const promises = snapshot.docs.map((docItem) =>
            deleteDoc(doc(db, "notifications", docItem.id))
        );

        await Promise.all(promises);
    };

    /* 🔥 SWIPE DELETE */
    const renderRightActions = (id) => (
        <TouchableOpacity
            onPress={() => deleteOne(id)}
            style={styles.deleteBox}
        >
            <Text style={styles.deleteText}>Delete</Text>
        </TouchableOpacity>
    );

    /* 🔥 ITEM */
    const renderItem = ({ item }) => (
        <>

            <Swipeable renderRightActions={() => renderRightActions(item.id)}>
                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => markAsRead(item.id)}
                    style={[
                        styles.card,
                        !item.read && styles.unreadCard,
                    ]}
                >
                    {!item.read && <View style={styles.unreadBar} />}

                    <View style={{ flex: 1 }}>
                        <Text
                            style={[
                                styles.title,
                                !item.read && styles.unreadTitle,
                            ]}
                        >
                            {item.title}
                        </Text>

                        <Text style={styles.body}>{item.body}</Text>

                        <Text style={styles.time}>
                            {item.createdAt?.seconds
                                ? new Date(
                                    item.createdAt.seconds * 1000
                                ).toLocaleString()
                                : ""}
                        </Text>
                    </View>
                </TouchableOpacity>
            </Swipeable>
        </>

    );

    return (
        <AppLayout
            title="Notifications"
            activeTab={activeTab}
            onTabChange={handleTabChange}
            navigation={navigation}

        >
            {notifications.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyIcon}>🔔</Text>
                    <Text style={styles.emptyTitle}>No Notifications</Text>
                    <Text style={styles.emptySub}>
                        You're all caught up!
                    </Text>
                </View>
            ) : (
                <>
                    <TouchableOpacity onPress={deleteAll}>
                        <Text style={styles.clearAll}>Clear All</Text>
                    </TouchableOpacity>
                    <FlatList
                        data={notifications}
                        keyExtractor={(item) => item.id}
                        renderItem={renderItem}
                        contentContainerStyle={{ padding: 16 }}
                        showsVerticalScrollIndicator={false}
                        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1a1a4e"]} />}
                    />
                </>

            )}
        </AppLayout>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        backgroundColor: "#fff",
        padding: 14,
        borderRadius: 14,
        marginBottom: 10,
        elevation: 2,
    },

    unreadCard: {
        backgroundColor: "#F5F9FF",
    },

    unreadBar: {
        width: 4,
        backgroundColor: "#1a1a4e",
        borderRadius: 4,
        marginRight: 10,
    },

    title: {
        fontSize: 14,
        fontWeight: "600",
    },

    unreadTitle: {
        fontWeight: "700",
    },

    body: {
        fontSize: 12,
        color: "#6B7280",
        marginTop: 4,
    },

    time: {
        fontSize: 11,
        color: "#9CA3AF",
        marginTop: 6,
    },

    deleteBox: {
        backgroundColor: "#EF4444",
        justifyContent: "center",
        alignItems: "center",
        width: 80,
        borderRadius: 14,
        marginBottom: 10,
    },

    deleteText: {
        color: "#fff",
        fontWeight: "600",
    },

    clearAll: {
        color: "#fc0b0b",
        fontWeight: "600",
        textAlign:'right',
        marginRight : 30
    },

    emptyContainer: {
        flex: 1,
        alignItems: "center",
        marginTop: 100,
    },

    emptyIcon: {
        fontSize: 40,
    },

    emptyTitle: {
        fontSize: 16,
        fontWeight: "600",
        marginTop: 10,
    },

    emptySub: {
        fontSize: 12,
        color: "#6B7280",
        marginTop: 4,
    },
});