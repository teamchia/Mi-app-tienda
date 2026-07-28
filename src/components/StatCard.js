import React from "react";
import { View, Text, StyleSheet } from "react-native";

export function StatCard({ label, value, accent, theme }) {
  var c = theme ? theme.colors : {
    card: "#fff",
    borderLight: "#EEF0F4",
    textSecondary: "#5B6472",
  };

  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.borderLight }]}>
      <Text style={[styles.value, { color: accent || c.text }]}>{value}</Text>
      <Text style={[styles.label, { color: c.textSecondary }]}>{label}</Text>
    </View>
  );
}

var styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 14,
    marginHorizontal: 4,
    borderWidth: 1,
  },
  value: { fontSize: 26, fontWeight: "800" },
  label: { fontSize: 12, marginTop: 4 },
});
