import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { fetchAllProducts, fetchCategories } from "../api/woocommerce";
import { analyzeSeo } from "../seo/seoChecker";
import { StatCard } from "../components/StatCard";

export default function DashboardScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    seoGood: 0,
    seoNeeds: 0,
    seoPoor: 0,
  });
  const [categories, setCategories] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);

  const load = useCallback(async () => {
    try {
      const [products, cats] = await Promise.all([
        fetchAllProducts(),
        fetchCategories(),
      ]);

      let seoGood = 0;
      let seoNeeds = 0;
      let seoPoor = 0;

      products.forEach((p) => {
        const { level } = analyzeSeo(p);
        if (level === "good") seoGood++;
        else if (level === "needs_work") seoNeeds++;
        else seoPoor++;
      });

      setStats({
        total: products.length,
        seoGood,
        seoNeeds,
        seoPoor,
      });

      setCategories(cats);
      setRecentProducts(products.slice(0, 5));
    } catch (e) {
      console.log("Error cargando dashboard:", e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load().finally(() => setLoading(false));
    }, [load])
  );

  const onRefresh = () => {
    setRefreshing(true);
    load().finally(() => setRefreshing(false));
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1F2A44" />
        <Text style={styles.loadingText}>Cargando tu tienda...</Text>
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
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Mi Tienda</Text>
        <Text style={styles.subtitle}>Panel de control</Text>
      </View>

      {/* Stats generales */}
      <Text style={styles.sectionTitle}>Resumen</Text>
      <View style={styles.statsRow}>
        <StatCard
          label="Total productos"
          value={stats.total}
          accent="#1F2A44"
        />
        <StatCard
          label="SEO completo"
          value={stats.seoGood}
          accent="#1E8A4C"
        />
      </View>
      <View style={[styles.statsRow, { marginTop: 8 }]}>
        <StatCard
          label="SEO a medias"
          value={stats.seoNeeds}
          accent="#B5790A"
        />
        <StatCard
          label="Falta SEO"
          value={stats.seoPoor}
          accent="#C0392B"
        />
      </View>

      {/* Accesos rápidos SEO */}
      <Text style={styles.sectionTitle}>Estado SEO</Text>
      <TouchableOpacity
        style={[styles.seoCard, { borderLeftColor: "#1E8A4C" }]}
        onPress={() =>
          navigation.navigate("Products", { filterSeoLevel: "good" })
        }
      >
        <Text style={styles.seoCardTitle}>✓ SEO Completo</Text>
        <Text style={styles.seoCardCount}>{stats.seoGood} productos</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.seoCard, { borderLeftColor: "#B5790A" }]}
        onPress={() =>
          navigation.navigate("Products", { filterSeoLevel: "needs_work" })
        }
      >
        <Text style={styles.seoCardTitle}>! SEO a medias</Text>
        <Text style={styles.seoCardCount}>{stats.seoNeeds} productos</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.seoCard, { borderLeftColor: "#C0392B" }]}
        onPress={() =>
          navigation.navigate("Products", { filterSeoLevel: "poor" })
        }
      >
        <Text style={styles.seoCardTitle}>✕ Falta SEO</Text>
        <Text style={styles.seoCardCount}>{stats.seoPoor} productos</Text>
      </TouchableOpacity>

      {/* Categorías */}
      <Text style={styles.sectionTitle}>Categorías</Text>
      {categories.length === 0 ? (
        <Text style={styles.empty}>No hay categorías creadas.</Text>
      ) : (
        categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={styles.categoryCard}
            onPress={() =>
              navigation.navigate("Products", {
                categoryId: cat.id,
                categoryName: cat.name,
              })
            }
          >
            <Text style={styles.categoryName}>{cat.name}</Text>
            <Text style={styles.categoryCount}>
              {cat.count || 0} productos →
            </Text>
          </TouchableOpacity>
        ))
      )}

      {/* Productos recientes */}
      <Text style={styles.sectionTitle}>Productos recientes</Text>
      {recentProducts.map((p) => {
        const { score, level } = analyzeSeo(p);
        const levelColor =
          level === "good"
            ? "#1E8A4C"
            : level === "needs_work"
            ? "#B5790A"
            : "#C0392B";
        return (
          <TouchableOpacity
            key={p.id}
            style={styles.recentCard}
            onPress={() =>
              navigation.navigate("ProductForm", { productId: p.id })
            }
          >
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={styles.recentName}>
                {p.name || "(Sin nombre)"}
              </Text>
              <Text style={styles.recentPrice}>
                {p.price ? `$${p.price}` : "Sin precio"}
              </Text>
            </View>
            <View style={[styles.scoreBadge, { backgroundColor: levelColor }]}>
              <Text style={styles.scoreText}>{score}</Text>
            </View>
          </TouchableOpacity>
        );
      })}

      {/* Botón nuevo producto */}
      <TouchableOpacity
        style={styles.newProductBtn}
        onPress={() => navigation.navigate("ProductForm", {})}
      >
        <Text style={styles.newProductText}>+ Nuevo producto</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
    paddingBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1F2A44",
  },
  subtitle: {
    fontSize: 14,
    color: "#5B6472",
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1F2A44",
    marginTop: 24,
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: "row",
    marginHorizontal: -4,
  },
  seoCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: "#EEF0F4",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  seoCardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2A44",
  },
  seoCardCount: {
    fontSize: 13,
    color: "#5B6472",
    fontWeight: "600",
  },
  categoryCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#EEF0F4",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2A44",
  },
  categoryCount: {
    fontSize: 13,
    color: "#5B6472",
  },
  recentCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#EEF0F4",
    flexDirection: "row",
    alignItems: "center",
  },
  recentName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2A44",
  },
  recentPrice: {
    fontSize: 12,
    color: "#5B6472",
    marginTop: 2,
  },
  scoreBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  scoreText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 13,
  },
  newProductBtn: {
    backgroundColor: "#1F2A44",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
    marginBottom: 20,
  },
  newProductText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  empty: {
    color: "#5B6472",
    fontSize: 13,
    textAlign: "center",
    marginTop: 8,
  },
});
