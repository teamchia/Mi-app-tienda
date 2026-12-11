import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  Image,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components/Button';

export default function ProductFormScreen({ route, navigation }) {
  const { theme } = useTheme();
  const editingProduct = route.params?.product || null;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [regularPrice, setRegularPrice] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState([]);

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name || '');
      setPrice(editingProduct.price || '');
      setRegularPrice(editingProduct.regular_price || '');
      setShortDescription(editingProduct.short_description?.replace(/<[^>]+>/g, '') || '');
      setDescription(editingProduct.description || '');
      setImages(editingProduct.images || []);
    }
  }, [editingProduct]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Campo requerido', 'Por favor ingresa al menos el nombre del producto.');
      return;
    }

    setLoading(true);
    try {
      const url = await AsyncStorage.getItem('wc_url');
      const key = await AsyncStorage.getItem('wc_key');
      const secret = await AsyncStorage.getItem('wc_secret');

      if (!url || !key || !secret) {
        Alert.alert('Ajustes faltantes', 'Configura tus claves de WooCommerce en Ajustes.');
        setLoading(false);
        return;
      }

      const productData = {
        name: name.trim(),
        type: 'simple',
        regular_price: regularPrice || price || '0',
        description: description,
        short_description: shortDescription,
      };

      const cleanUrl = url.replace(/\/$/, '');
      const authHeader = `Basic ${btoa(`${key}:${secret}`)}`;

      if (editingProduct?.id) {
        // Actualizar
        await axios.put(`${cleanUrl}/wp-json/wc/v3/products/${editingProduct.id}`, productData, {
          headers: { Authorization: authHeader },
        });
        Alert.alert('✅ Éxito', 'Producto actualizado correctamente.');
      } else {
        // Crear
        await axios.post(`${cleanUrl}/wp-json/wc/v3/products`, productData, {
          headers: { Authorization: authHeader },
        });
        Alert.alert('✅ Éxito', 'Producto creado en WooCommerce.');
      }

      navigation.goBack();
    } catch (error) {
      console.log('Error guardando producto:', error);
      Alert.alert('❌ Error', 'No se pudo guardar el producto en WooCommerce.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.title, { color: theme.colors.text }]}>
        {editingProduct ? '✏️ Editar Producto' : '📝 Nuevo Producto Manual'}
      </Text>

      {images.length > 0 && (
        <ScrollView horizontal style={styles.imageScroll}>
          {images.map((img, idx) => (
            <Image key={idx} source={{ uri: img.src }} style={styles.thumb} />
          ))}
        </ScrollView>
      )}

      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Nombre del Producto *</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="Ej: Camiseta de Algodón Orgánico"
        placeholderTextColor="#94A3B8"
        value={name}
        onChangeText={setName}
      />

      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Precio Regular ($)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
            placeholder="29.99"
            placeholderTextColor="#94A3B8"
            keyboardType="numeric"
            value={regularPrice}
            onChangeText={setRegularPrice}
          />
        </View>
        <View style={styles.col}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Precio Oferta ($)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
            placeholder="19.99"
            placeholderTextColor="#94A3B8"
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
          />
        </View>
      </View>

      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Descripción Corta</Text>
      <TextInput
        style={[styles.input, styles.textAreaShort, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="Breve resumen persuasivo..."
        placeholderTextColor="#94A3B8"
        multiline
        value={shortDescription}
        onChangeText={setShortDescription}
      />

      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Descripción Completa (HTML)</Text>
      <TextInput
        style={[styles.input, styles.textArea, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="Características detalladas, beneficios..."
        placeholderTextColor="#94A3B8"
        multiline
        value={description}
        onChangeText={setDescription}
      />

      <Button
        title={editingProduct ? 'Actualizar Producto' : 'Guardar en WooCommerce'}
        onPress={handleSave}
        loading={loading}
        style={styles.saveBtn}
      />

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {
    flex: 1,
  },
  textAreaShort: {
    height: 70,
    textAlignVertical: 'top',
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  saveBtn: {
    marginTop: 14,
  },
  imageScroll: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  thumb: {
    width: 70,
    height: 70,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: '#F1F5F9',
  },
});
