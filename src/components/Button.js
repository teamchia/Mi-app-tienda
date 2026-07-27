import React from "react";
import { TouchableOpacity, Text, StyleSheet } from "react-native";

export function Button({ title, onPress, variant = "primary", disabled }) {
  return (
    <TouchableOpacity
      style={[
        styles.base,
        variant === "primary" ? styles.primary : styles.secondary,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <Text style={variant === "primary" ? styles.textPrimary : styles.textSecondary}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: "#1F2A44" },
  secondary: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#1F2A44" },
  disabled: { opacity: 0.5 },
  textPrimary: { color: "#fff", fontWeight: "700", fontSize: 15 },
  textSecondary: { color: "#1F2A44", fontWeight: "700", fontSize: 15 },
});
