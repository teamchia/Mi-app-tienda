import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { fetchAllProducts } from "../api/woocommerce";
import { analyzeSeo } from "../seo/seoChecker";
import {
  requestNotificationPermissions,
  analyzeSeoAndNotify,
} from "../api/notifications";

export default function NotificationsScreen({ navigation }) {
  var loading_state = useState(true);
  var loading = loading_state[0];
  var setLoading = loading_state[1];

  var refreshing_state = useState(false);
  var refreshing = refreshing_state[0];
  var setRefreshing = refreshing_state[1];

  var analyzing_state = useState(false);
  var analyzing = analyzing_state[0];
  var setAnalyzing = analyzing_state[1];

  var stats_state = useState(null);
  var stats = stats_state[0];
  var setStats = stats_state[1];

  var poorProducts_state = useState([]);
  var poorProducts = poorProducts_state[0];
  var setPoorProducts = poorProducts_state[1];

  var noImageProducts_state = useState([]);
  var noImageProducts = noImageProducts_state[0];
  var setNoImageProducts = noImageProducts_state[1];

  var noDescProducts_state = useState([]);
  var noDescProducts = noDescProducts_state[0];
  var setNoDescProducts = noDescProducts_state[1];

  var noKeywordProducts_state = useState([]);
  var noKeywordProducts = noKeywordProducts_state[0];
  var setNoKeywordProducts = noKeywordProducts_state[1];

  var load = useCallback(async function() {
    try {
      var products = await fetchAllProducts();

      var poor = [];
      var noImg = [];
      var noDesc = [];
      var noKw = [];

      products.forEach(function(p) {
        var seo = analyzeSeo(p);

        if (seo.level === "poor") poor.push(p);

        if (!p.images || p.images.length === 0) noImg.push(p);

        if (!p.short_description && !p.description) noDesc.push(p);

        var hasKw = false;
        if (p.meta_data) {
          p.meta_data.forEach(function(m) {
            if (m.key === "_seo_focus_keyword" && m.value) hasKw = true;
          });
        }
        if (!hasKw) noKw.push(p);
      });

      setPoorProducts(poor);
      setNoImageProducts(noImg);
      setNoDescProducts(noDesc);
      setNoKeywordProducts(noKw);

      setStats({
        total: products.length,
        poorSeo: poor.length,
        noImage: noImg.length,
        noDescription: noDesc.length,
        noKeyword: noKw.length,
      });
    } catch (e) {
      Alert.alert("Error", "No se pudo analizar los productos.");
    }
  }, []);

  useFocusEffect(
    useCallback(function() {
      setLoading(true);
      load().finally(function() { setLoading(false); });
    }, [load])
  );

  var onRefresh = function() {
    setRefreshing(true);
    load().finally(function() { setRefreshing(false); });
  };

  var handleAnalyzeAndNotify = async function() {
    setAnalyzing(true);
    try {
      var granted = await requestNotificationPermissions();
      if (!granted) {
        Alert.alert(
          "Permiso denegado",
          "Necesitamos permiso para enviarte notificaciones. Actívalo en Ajustes."
        );
        return;
      }
      var result = await analyzeSeoAndNotify();
      if (result) {
        Alert.alert(
          "Analisis completado",
          "Se enviaron las notificaciones con el estado de tu tienda."
        );
      }
    } catch (e) {
      Alert.alert("Error", "No se pudo completar el analisis.");
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1F2A44" />
        <Text style={styles.loadingText}>Analizando tu tienda...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Notificaciones SEO</Text>
        <Text style={styles.subtitle}>Estado de tu tienda</Text>
      </View>

      <TouchableOpacity
        style={[styles.analyzeBtn, analyzing && { opacity: 0.6 }]}
        onPress={handleAnalyzeAndNotify}
        disabled={analyzing}
      >
        {analyzing ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.analyzeBtnText}>
            Analizar y enviar notificaciones
          </Text>
        )}
      </TouchableOpacity>

      {stats ? (
        <View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Resumen de tu tienda</Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{stats.total}</Text>
                <Text style={styles.summaryLabel}>Total</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: "#C0392B" }]}>
                  {stats.poorSeo}
                </Text>
                <Text style={styles.summaryLabel}>SEO bajo</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: "#B5790A" }]}>
                  {stats.noImage}
                </Text>
                <Text style={styles.summaryLabel}>Sin imagen</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: "#B5790A" }]}>
                  {stats.noKeyword}
                </Text>
                <Text style={styles.summaryLabel}>Sin keyword</Text>
              </View>
            </View>
          </View>

          {poorProducts.length > 0 ? (
            <View style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <Text style={styles.alertIcon}>🔴</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.alertTitle}>SEO Critico</Text>
                  <Text style={styles.alertSubtitle}>
                    {poorProducts.length} productos necesitan atencion urgente
                  </Text>
                </View>
              </View>
              {poorProducts.slice(0, 3).map(function(p) {
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.productItem}
                    onPress={function() {
                      navigation.navigate("ProductForm", { productId: p.id });
                    }}
                  >
                    <Text numberOfLines={1} style={styles.productItemName}>
                      {p.name || "(Sin nombre)"}
                    </Text>
                    <Text style={styles.productItemScore}>
                      {"SEO: " + analyzeSeo(p).score + " →"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              {poorProducts.length > 3 ? (
                <Text style={styles.moreText}>
                  {"+ " + (poorProducts.length - 3) + " más"}
                </Text>
              ) : null}
            </View>
          ) : null}

          {noImageProducts.length > 0 ? (
            <View style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <Text style={styles.alertIcon}>🟡</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.alertTitle}>Sin imagen</Text>
                  <Text style={styles.alertSubtitle}>
                    {noImageProducts.length + " productos sin foto"}
                  </Text>
                </View>
              </View>
              {noImageProducts.slice(0, 3).map(function(p) {
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.productItem}
                    onPress={function() {
                      navigation.navigate("ProductForm", { productId: p.id });
                    }}
                  >
                    <Text numberOfLines={1} style={styles.productItemName}>
                      {p.name || "(Sin nombre)"}
                    </Text>
                    <Text style={styles.productItemScore}>Agregar →</Text>
                  </TouchableOpacity>
                );
              })}
              {noImageProducts.length > 3 ? (
                <Text style={styles.moreText}>
                  {"+ " + (noImageProducts.length - 3) + " más"}
                </Text>
              ) : null}
            </View>
          ) : null}

          {noDescProducts.length > 0 ? (
            <View style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <Text style={styles.alertIcon}>🟡</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.alertTitle}>Sin descripcion</Text>
                  <Text style={styles.alertSubtitle}>
                    {noDescProducts.length + " productos sin descripcion"}
                  </Text>
                </View>
              </View>
              {noDescProducts.slice(0, 3).map(function(p) {
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.productItem}
                    onPress={function() {
                      navigation.navigate("ProductForm", { productId: p.id });
                    }}
                  >
                    <Text numberOfLines={1} style={styles.productItemName}>
                      {p.name || "(Sin nombre)"}
                    </Text>
                    <Text style={styles.productItemScore}>Agregar →</Text>
                  </TouchableOpacity>
                );
              })}
              {noDescProducts.length > 3 ? (
                <Text style={styles.moreText}>
                  {"+ " + (noDescProducts.length - 3) + " más"}
                </Text>
              ) : null}
            </View>
          ) : null}

          {noKeywordProducts.length > 0 ? (
            <View style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <Text style={styles.alertIcon}>🟡</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.alertTitle}>Sin palabra clave</Text>
                  <Text style={styles.alertSubtitle}>
                    {noKeywordProducts.length + " productos sin keyword SEO"}
                  </Text>
                </View>
              </View>
              {noKeywordProducts.slice(0, 3).map(function(p) {
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.productItem}
                    onPress={function() {
                      navigation.navigate("ProductForm", { productId: p.id });
                    }}
                  >
                    <Text numberOfLines={1} style={styles.productItemName}>
                      {p.name || "(Sin nombre)"}
                    </Text>
                    <Text style={styles.productItemScore}>Agregar →</Text>
                  </TouchableOpacity>
                );
              })}
              {noKeywordProducts.length > 3 ? (
                <Text style={styles.moreText}>
                  {"+ " + (noKeywordProducts.length - 3) + " más"}
                </Text>
              ) : null}
            </View>
          ) : null}

          {stats.poorSeo === 0 && stats.noImage === 0 && stats.noDescription === 0 ? (
            <View style={styles.allGoodCard}>
              <Text style={styles.allGoodIcon}>✅</Text>
              <Text style={styles.allGoodTitle}>Todo en orden</Text>
              <Text style={styles.allGoodSubtitle}>
                Todos tus productos tienen buen SEO. Sigue asi!
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

var styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F7FB",
    paddingHorizontal: 20,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F6F7FB",
  },
  loadingText: {
    marginTop: 12,
    color: "#5B6472",
    fontSize: 14,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1F2A44",
  },
  subtitle: {
    fontSize: 13,
    color: "#5B6472",
    marginTop: 4,
  },
  analyzeBtn: {
    backgroundColor: "#1F2A44",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 20,
  },
  analyzeBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#EEF0F4",
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1F2A44",
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryItem: {
    alignItems: "center",
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1F2A44",
  },
  summaryLabel: {
    fontSize: 11,
    color: "#5B6472",
    marginTop: 2,
  },
  alertCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#EEF0F4",
  },
  alertHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
  },
  alertIcon: {
    fontSize: 20,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1F2A44",
  },
  alertSubtitle: {
    fontSize: 12,
    color: "#5B6472",
    marginTop: 2,
  },
  productItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#F0F1F5",
  },
  productItemName: {
    flex: 1,
    fontSize: 13,
    color: "#1F2A44",
    fontWeight: "600",
  },
  productItemScore: {
    fontSize: 12,
    color: "#1F2A44",
    fontWeight: "700",
    marginLeft: 8,
  },
  moreText: {
    fontSize: 12,
    color: "#B8BEC9",
    marginTop: 8,
    textAlign: "center",
  },
  allGoodCard: {
    backgroundColor: "#E4F7EC",
    borderRadius: 14,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
  },
  allGoodIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  allGoodTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1E8A4C",
    marginBottom: 6,
  },
  allGoodSubtitle: {
    fontSize: 13,
    color: "#1E8A4C",
    textAlign: "center",
  },
});
