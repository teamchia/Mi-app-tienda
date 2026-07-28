import React, { useCallback, useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  AppState,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { fetchAllProducts, fetchCategories } from "../api/woocommerce";
import { analyzeSeo } from "../seo/seoChecker";
import { StatCard } from "../components/StatCard";
import { SyncIndicator } from "../components/SyncIndicator";
import { useTheme } from "../context/ThemeContext";
import { syncData, getCachedData, needsSync } from "../api/syncService";

var AUTO_SYNC_INTERVAL = 5 * 60 * 1000;

export default function DashboardScreen({ navigation }) {
  var themeCtx = useTheme();
  var theme = themeCtx.theme;
  var c = theme.colors;

  var loading_state = useState(true);
  var loading = loading_state[0];
  var setLoading = loading_state[1];

  var refreshing_state = useState(false);
  var refreshing = refreshing_state[0];
  var setRefreshing = refreshing_state[1];

  var stats_state = useState({ total: 0, seoGood: 0, seoNeeds: 0, seoPoor: 0 });
  var stats = stats_state[0];
  var setStats = stats_state[1];

  var categories_state = useState([]);
  var categories = categories_state[0];
  var setCategories = categories_state[1];

  var recentProducts_state = useState([]);
  var recentProducts = recentProducts_state[0];
  var setRecentProducts = recentProducts_state[1];

  var syncInterval = useRef(null);
  var appState = useRef(AppState.currentState);

  var processData = function(data) {
    if (!data) return;
    setStats(data.stats);
    setCategories(data.categories);
    setRecentProducts(data.products.slice(0, 5));
  };

  var load = useCallback(async function() {
    try {
      var cached = await getCachedData();
      if (cached) {
        processData(cached);
        setLoading(false);
      }

      var shouldSync = await needsSync();
      if (shouldSync || !cached) {
        var data = await syncData();
        processData(data);
      }
    } catch (e) {
      try {
        var products = await fetchAllProducts();
        var cats = await fetchCategories();

        var seoGood = 0;
        var seoNeeds = 0;
        var seoPoor = 0;

        products.forEach(function(p) {
          var level = analyzeSeo(p).level;
          if (level === "good") seoGood++;
          else if (level === "needs_work") seoNeeds++;
          else seoPoor++;
        });

        setStats({ total: products.length, seoGood: seoGood, seoNeeds: seoNeeds, seoPoor: seoPoor });
        setCategories(cats);
        setRecentProducts(products.slice(0, 5));
      } catch (err) {
        console.log("Error cargando:", err.message);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(function() {
      setLoading(true);
      load().finally(function() { setLoading(false); });
    }, [load])
  );

  useEffect(function() {
    syncInterval.current = setInterval(function() {
      syncData().then(function(data) {
        processData(data);
      }).catch(function() {});
    }, AUTO_SYNC_INTERVAL);

    var subscription = AppState.addEventListener("change", function(nextState) {
      if (appState.current.match(/inactive|background/) && nextState === "active") {
        load();
      }
      appState.current = nextState;
    });

    return function() {
      if (syncInterval.current) clearInterval(syncInterval.current);
      subscription.remove();
    };
  }, [load]);

  var onRefresh = function() {
    setRefreshing(true);
    syncData().then(function(data) {
      processData(data);
    }).catch(function() {}).finally(function() {
      setRefreshing(false);
    });
  };

  var handleSyncComplete = function(data) {
    processData(data);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator size="large" color={c.primary} />
        <Text style={[styles.loadingText, { color: c.textSecondary }]}>
          Cargando tu tienda...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: c.background }]}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>Mi Tienda</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          Panel de control
        </Text>
      </View>

      <SyncIndicator onSyncComplete={handleSyncComplete} theme={theme} />

      <Text style={[styles.sectionTitle, { color: c.text }]}>Resumen</Text>
      <View style={styles.statsRow}>
        <StatCard label="Total" value={stats.total} accent={c.primary} theme={theme} />
        <StatCard label="SEO bien" value={stats.seoGood} accent={c.success} theme={theme} />
      </View>
      <View style={[styles.statsRow, { marginTop: 8 }]}>
        <StatCard label="SEO medio" value={stats.seoNeeds} accent={c.warning} theme={theme} />
        <StatCard label="Falta SEO" value={stats.seoPoor} accent={c.error} theme={theme} />
      </View>

      <Text style={[styles.sectionTitle, { color: c.text }]}>Estado SEO</Text>

      <TouchableOpacity
        style={[styles.seoCard, { backgroundColor: c.card, borderColor: c.borderLight, borderLeftColor: c.success }]}
        onPress={function() { navigation.navigate("Products", { filterSeoLevel: "good" }); }}
      >
        <Text style={[styles.seoCardTitle, { color: c.text }]}>SEO Completo</Text>
        <Text style={[styles.seoCardCount, { color: c.textSecondary }]}>
          {stats.seoGood + " productos"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.seoCard, { backgroundColor: c.card, borderColor: c.borderLight, borderLeftColor: c.warning }]}
        onPress={function() { navigation.navigate("Products", { filterSeoLevel: "needs_work" }); }}
      >
        <Text style={[styles.seoCardTitle, { color: c.text }]}>SEO a medias</Text>
        <Text style={[styles.seoCardCount, { color: c.textSecondary }]}>
          {stats.seoNeeds + " productos"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.seoCard, { backgroundColor: c.card, borderColor: c.borderLight, borderLeftColor: c.error }]}
        onPress={function() { navigation.navigate("Products", { filterSeoLevel: "poor" }); }}
      >
        <Text style={[styles.seoCardTitle, { color: c.text }]}>Falta SEO</Text>
        <Text style={[styles.seoCardCount, { color: c.textSecondary }]}>
          {stats.seoPoor + " productos"}
        </Text>
      </TouchableOpacity>

      <Text style={[styles.sectionTitle, { color: c.text }]}>Categorias</Text>
      {categories.length === 0 ? (
        <Text style={[styles.empty, { color: c.textSecondary }]}>
          No hay categorias creadas.
        </Text>
      ) : (
        categories.map(function(cat) {
          return (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryCard, { backgroundColor: c.card, borderColor: c.borderLight }]}
              onPress={function() {
                navigation.navigate("Products", { categoryId: cat.id, categoryName: cat.name });
              }}
            >
              <Text style={[styles.categoryName, { color: c.text }]}>{cat.name}</Text>
              <Text style={[styles.categoryCount, { color: c.textSecondary }]}>
                {(cat.count || 0) + " productos"}
              </Text>
            </TouchableOpacity>
          );
        })
      )}

      <Text style={[styles.sectionTitle, { color: c.text }]}>Productos recientes</Text>
      {recentProducts.map(function(p) {
        var seoResult = analyzeSeo(p);
        var levelColor = seoResult.level === "good" ? c.success : seoResult.level === "needs_work" ? c.warning : c.error;
        return (
          <TouchableOpacity
            key={p.id}
            style={[styles.recentCard, { backgroundColor: c.card, borderColor: c.borderLight }]}
            onPress={function() { navigation.navigate("ProductForm", { productId: p.id }); }}
          >
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={[styles.recentName, { color: c.text }]}>
                {p.name || "(Sin nombre)"}
              </Text>
              <Text style={[styles.recentPrice, { color: c.textSecondary }]}>
                {p.price ? "$" + p.price : "Sin precio"}
              </Text>
            </View>
            <View style={[styles.scoreBadge, { backgroundColor: levelColor }]}>
              <Text style={styles.scoreText}>{seoResult.score}</Text>
            </View>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        style={[styles.newProductBtn, { backgroundColor: c.primary }]}
        onPress={function() { navigation.navigate("ProductForm", {}); }}
      >
        <Text style={styles.newProductText}>+ Nuevo producto</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

var styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { marginTop: 12, fontSize: 14 },
  header: { paddingTop: 60, paddingBottom: 20 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 14, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginTop: 24, marginBottom: 12 },
  statsRow: { flexDirection: "row", marginHorizontal: -4 },
  seoCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  seoCardTitle: { fontSize: 14, fontWeight: "700" },
  seoCardCount: { fontSize: 13, fontWeight: "600" },
  categoryCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryName: { fontSize: 14, fontWeight: "700" },
  categoryCount: { fontSize: 13 },
  recentCard: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  recentName: { fontSize: 14, fontWeight: "700" },
  recentPrice: { fontSize: 12, marginTop: 2 },
  scoreBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  scoreText: { color: "#fff", fontWeight: "800", fontSize: 13 },
  newProductBtn: {
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
    marginBottom: 20,
  },
  newProductText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  empty: { fontSize: 13, textAlign: "center", marginTop: 8 },
});
