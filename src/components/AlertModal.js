import React, { useState, useImperativeHandle, forwardRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import Modal from "react-native-modal";

const AlertModal = forwardRef((props, ref) => {
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState({
    title: "",
    message: "",
    buttons: [],
  });

  useImperativeHandle(ref, () => ({
    show: (title, message, buttons = [{ text: "OK", onPress: () => {} }]) => {
      setConfig({ title, message, buttons });
      setVisible(true);
    },
    hide: () => {
      setVisible(false);
    },
  }));

  const handlePress = (button) => {
    setVisible(false);
    if (button.onPress) {
      // Use setTimeout so the modal starts closing before the callback runs
      setTimeout(() => button.onPress(), 0);
    }
  };

  const getButtonStyle = (button, index) => {
    const isCancel = button.style === "cancel";
    const isDestructive = button.style === "destructive";
    const isLast = index === config.buttons.length - 1;

    return [
      styles.button,
      isCancel && styles.cancelButton,
      isDestructive && styles.destructiveButton,
      !isLast && styles.buttonBorder,
    ];
  };

  const getButtonTextStyle = (button) => {
    const isCancel = button.style === "cancel";
    const isDestructive = button.style === "destructive";

    return [
      styles.buttonText,
      isCancel && styles.cancelButtonText,
      isDestructive && styles.destructiveButtonText,
    ];
  };

  return (
    <Modal
      isVisible={visible}
      animationIn="fadeIn"
      animationOut="fadeOut"
      backdropOpacity={0.5}
      onBackdropPress={() => {
        const cancelButton = config.buttons.find((b) => b.style === "cancel");
        if (cancelButton) {
          handlePress(cancelButton);
        }
      }}
      useNativeDriver
    >
      <View style={styles.container}>
        <View style={styles.content}>
          {config.title ? <Text style={styles.title}>{config.title}</Text> : null}
          {config.message ? <Text style={styles.message}>{config.message}</Text> : null}
        </View>

        <View style={styles.buttonsContainer}>
          {config.buttons.map((button, index) => (
            <TouchableOpacity
              key={index}
              style={getButtonStyle(button, index)}
              onPress={() => handlePress(button)}
              activeOpacity={0.7}
            >
              <Text style={getButtonTextStyle(button)}>{button.text || "OK"}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    borderRadius: 20,
    overflow: "hidden",
    marginHorizontal: 40,
  },
  content: {
    padding: 24,
    alignItems: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 20,
  },
  buttonsContainer: {
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  button: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1a1a4e",
  },
  cancelButtonText: {
    fontWeight: "700",
    color: "#6B7280",
  },
  destructiveButtonText: {
    color: "#DC2626",
  },
});

export default AlertModal;
