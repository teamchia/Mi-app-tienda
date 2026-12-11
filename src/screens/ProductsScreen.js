import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function ProductsScreen({ navigation }) {
  const { theme } = useTheme();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Carga inicial o recarga
  const loadProducts = async () => {
    setLoading(true);
    try {
      // Si tienes un servicio de api conectado, lo llamará aquí
      setProducts([]);
    } catch (error) {
      console.log('Error cargando productos:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadProducts();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Botón flotante para Crear con IA */}
      <TouchableOpacity
        style={styles.fabAi}
        onPress={() => navigation.navigate('QuickCreate')}
      >
        <Text style={styles.fabText}>✨ Crear con IA</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
            Cargando catálogo...
          </Text>
        </View>
      ) : products.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
            No hay productos aún
          </Text>
          <Text style={[styles.emptyDesc, { color: theme.colors.textSecondary }]}>
            Usa el botón de abajo para generar tu primer producto en fondo blanco con IA.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate('QuickCreate')}
          >
            <Text style={styles.primaryBtnText}>+ Crear Primer Producto</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.productCard, { backgroundColor: theme.colors.card }]}
              onPress={() => navigation.navigate('ProductForm', { product: item })}
            >
              {item.images && item.images[0] ? (
                <Image source={{ uri: item.images[0].src }} style={styles.productImg} />
              ) : (
                <View style={[styles.productImg, styles.placeholderImg]}>
                  <Text>📷</Text>
                </View>
              )}
              <View style={styles.productInfo}>
                <Text style={[styles.productName, { color: theme.colors.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.productPrice}>${item.price || '0.00'}</Text>
                <Text style={[styles.productStatus, { color: item.status === 'publish' ? '#10B981' : '#F59E0B' }]}>
                  {item.status === 'publish' ? '● Publicado' : '● Borrador'}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  emptyIcon: {
    fontSize: 50,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 18,
  },
  primaryBtn: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  fabAi: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#1E293B',
    borderColor: '#3B82F6',
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 30,
    zIndex: 99,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  fabText: {
    color: '#60A5FA',
    fontWeight: 'bold',
    fontSize: 14,
  },
  productCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    alignItems: 'center',
    elevation: 1,
  },
  productImg: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  placeholderImg: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    marginLeft: 14,
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#3B82F6',
    marginBottom: 2,
  },
  productStatus: {
    fontSize: 11,
    fontWeight: '500',
  },
});
