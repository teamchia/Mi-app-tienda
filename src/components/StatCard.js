import React from "react";
import { View, Text, StyleSheet } from "react-native";

export function StatCard({ label, value, accent = "#1F2A44" }) {
  return (
    <View style={styles.card}>
      <Text style={[styles.value, { color: accent }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 14,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: "#EEF0F4",
  },
  value: { fontSize: 26, fontWeight: "800" },
  label: { fontSize: 12, color: "#5B6472", marginTop: 4 },
});
