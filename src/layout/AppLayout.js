import React, { useState, useRef } from "react";
import {
  View,
  Animated,
  TouchableWithoutFeedback,
  StyleSheet,
  Dimensions,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import Header from "./Header";
import BottomBar from "./BottomTabs";
import CustomDrawer from "./Drawer";

const { width } = Dimensions.get("window");

export default function AppLayout({
  title,
  activeTab,
  onTabChange,
  children,
  navigation,
  showBack,
  hideBottom,
  drawerMovement
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const slideAnim = useRef(new Animated.Value(-width)).current;

  const openDrawer = () => {
    setDrawerOpen(true);
    drawerMovement && drawerMovement(true)
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
  };

  const closeDrawer = () => {
    Animated.timing(slideAnim, {
      toValue: -width,
      duration: 280,
      useNativeDriver: true,
    }).start(() => {
      setDrawerOpen(false)
      drawerMovement && drawerMovement(false)
    });
  };

  return (
    <>
      {/* STATUS BAR */}

      <StatusBar
        backgroundColor="#1a1a4e"
        barStyle="light-content"
      />

      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>

        {/* GRADIENT BACKGROUND */}

        <LinearGradient
          colors={["#EEF2FF", "#F8FAFC"]}
          style={{ flex: 1 }}
        >

          {/* HEADER */}

          <Header
            title={title}
            onMenuPress={openDrawer}
            showBack={showBack}
            onBackPress={() => navigation.goBack()}
            navigation={navigation}
          />

          {/* MAIN CONTENT */}

          <View style={styles.contentContainer}>
            {children}
          </View>

          {/* BOTTOM NAV */}
          {!hideBottom && (
            <BottomBar active={activeTab} onChange={onTabChange} />

          )}

        </LinearGradient>

        {/* DRAWER */}

        {drawerOpen && (
          <>
            <TouchableWithoutFeedback onPress={closeDrawer}>
              <View style={styles.overlay} />
            </TouchableWithoutFeedback>

            <Animated.View
              style={[
                styles.drawerContainer,
                { transform: [{ translateX: slideAnim }] },
              ]}
            >
              <CustomDrawer
                navigation={navigation}
                onClose={closeDrawer}
              />
            </Animated.View>
          </>
        )}
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
  },

  contentContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
  },

  overlay: {
    position: "absolute",
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.35)",
  },

  drawerContainer: {
    position: "absolute",
    height: "100%",
    width: 260,
    left: 0,
    top: 0,
  },

});