import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function DashboardScreen({ navigation }) {
  const { theme } = useTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.primary }]}>
        <Text style={styles.title}>Panel de Control</Text>
        <Text style={styles.subtitle}>Gestor de Tienda WooCommerce con IA</Text>
      </View>

      <View style={styles.content}>
        {/* Tarjeta de Acción Rápida: Crear con IA */}
        <TouchableOpacity
          style={[styles.card, styles.aiCard]}
          onPress={() => navigation.navigate('QuickCreate')}
        >
          <Text style={styles.cardBadge}>✨ RECOMENDADO</Text>
          <Text style={styles.cardTitleWhite}>Crear Producto con IA</Text>
          <Text style={styles.cardSubtitleWhite}>
            Sube 1 foto y el nombre: genera títulos, descripción y 4 fotos en fondo blanco automáticamente.
          </Text>
          <View style={styles.btnAction}>
            <Text style={styles.btnActionText}>Comenzar ahora →</Text>
          </View>
        </TouchableOpacity>

        {/* Acceso a lista de productos */}
        <TouchableOpacity
          style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
          onPress={() => navigation.navigate('Products')}
        >
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>📦 Ver Catálogo</Text>
          <Text style={[styles.cardSubtitle, { color: theme.colors.textSecondary }]}>
            Consulta y edita los productos publicados en tu tienda.
          </Text>
        </TouchableOpacity>

        {/* Acceso a Crear Tradicional */}
        <TouchableOpacity
          style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
          onPress={() => navigation.navigate('ProductForm')}
        >
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>📝 Creación Manual</Text>
          <Text style={[styles.cardSubtitle, { color: theme.colors.textSecondary }]}>
            Crea un producto rellenando todos los campos manualmente.
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 4,
  },
  content: {
    padding: 20,
  },
  card: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  aiCard: {
    backgroundColor: '#1E293B',
    borderColor: '#3B82F6',
    borderWidth: 1.5,
  },
  cardBadge: {
    color: '#60A5FA',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  cardTitleWhite: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  cardSubtitleWhite: {
    fontSize: 13,
    color: '#CBD5E1',
    lineHeight: 18,
    marginBottom: 15,
  },
  btnAction: {
    backgroundColor: '#3B82F6',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  btnActionText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
});
