import React from "react";
import { View, Text, StyleSheet } from "react-native";

const COLORS = {
  good: { bg: "#E4F7EC", fg: "#1E8A4C", label: "SEO bien" },
  needs_work: { bg: "#FFF4DE", fg: "#B5790A", label: "SEO a medias" },
  poor: { bg: "#FDEAEA", fg: "#C0392B", label: "Falta SEO" },
};

export function SeoBadge({ score, level }) {
  const c = COLORS[level] || COLORS.poor;
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, { color: c.fg }]}>
        {c.label} · {score}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  text: { fontSize: 12, fontWeight: "700" },
});
