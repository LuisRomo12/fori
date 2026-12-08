// ============================================================
//  FlowerDetailScreen — Product detail + Add to Cart form
// ============================================================
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, Alert, ActivityIndicator, SafeAreaView,
} from 'react-native';
import Colors from '../theme/colors';
import API_CONFIG from '../config/api';
import { useAuth } from '../context/AuthContext';
import { mxnToUsd, fetchMxnToUsdRate } from '../api/currency';
import { addFavorite, removeFavorite, fetchFavorites } from '../api/firebase';

export const FlowerDetailScreen = ({ route, navigation }) => {
  const { flor } = route.params;
  const { userToken, userEmail } = useAuth();

  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [usdRate, setUsdRate] = useState(null);
  const [isFav, setIsFav] = useState(false);

  useEffect(() => {
    fetchMxnToUsdRate().then(setUsdRate);
    if (userEmail) {
      fetchFavorites(userEmail).then(favs => setIsFav(favs.includes(flor.id)));
    }
  }, []);

  const handleAddToCart = async () => {
    if (!userToken) {
      Alert.alert('Sesión requerida', 'Inicia sesión para agregar al carrito.');
      return;
    }
    if (quantity < 1) return;

    setAddingToCart(true);
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/user/carrito/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ flor_id: flor.id, cantidad: quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Error al agregar al carrito');
      }
      Alert.alert('✅ Agregado', `${quantity}x ${flor.nombre} agregado al carrito.`, [
        { text: 'Ver Carrito', onPress: () => navigation && navigation.navigate('Cart') },
        { text: 'Seguir Comprando', style: 'cancel' },
      ]);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setAddingToCart(false);
    }
  };

  const handleToggleFav = async () => {
    if (!userEmail) return;
    if (isFav) {
      await removeFavorite(userEmail, flor.id);
      setIsFav(false);
    } else {
      await addFavorite(userEmail, flor);
      setIsFav(true);
    }
  };

  const usdPrice = mxnToUsd(flor.precio, usdRate);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Image */}
        <View style={styles.imageBox}>
          {flor.imagen_url && flor.imagen_url.startsWith('data:image') ? (
            <Image source={{ uri: flor.imagen_url }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={{ fontSize: 72 }}>🌸</Text>
            </View>
          )}
          <TouchableOpacity style={styles.favBtn} onPress={handleToggleFav}>
            <Text style={{ fontSize: 24 }}>{isFav ? '❤️' : '🤍'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation?.goBack()}>
            <Text style={styles.backText}>← Volver</Text>
          </TouchableOpacity>
        </View>

        {/* Info Card */}
        <View style={styles.card}>
          <Text style={styles.name}>{flor.nombre}</Text>

          {/* Price */}
          <View style={styles.priceRow}>
            <Text style={styles.price}>${parseFloat(flor.precio).toFixed(2)} MXN</Text>
            {usdPrice && (
              <View style={styles.usdBadge}>
                <Text style={styles.usdText}>{usdPrice} USD</Text>
                <Text style={styles.usdApi}>💱 ExchangeRate-API</Text>
              </View>
            )}
          </View>

          {/* Stock */}
          <View style={styles.stockRow}>
            <View style={[styles.stockBadge, flor.stock > 0 ? styles.inStock : styles.outStock]}>
              <Text style={[styles.stockText, flor.stock > 0 ? styles.inStockText : styles.outStockText]}>
                {flor.stock > 0 ? `✓ En stock: ${flor.stock} disponibles` : '✗ Agotado'}
              </Text>
            </View>
          </View>

          {/* Description */}
          {flor.descripcion_detallada ? (
            <View style={styles.descBox}>
              <Text style={styles.descTitle}>Descripción</Text>
              <Text style={styles.desc}>{flor.descripcion_detallada}</Text>
            </View>
          ) : null}

          {/* Tags */}
          {flor.tags ? (
            <View style={styles.tagsRow}>
              {String(flor.tags).split(',').map((tag, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{tag.trim()}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* ── ADD TO CART FORM ── */}
          <View style={styles.cartForm}>
            <Text style={styles.cartFormTitle}>🛍️ Agregar al Carrito</Text>

            {/* Quantity Selector */}
            <View style={styles.qtyRow}>
              <Text style={styles.qtyLabel}>Cantidad:</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setQuantity(q => Math.max(1, q - 1))}
              >
                <Text style={styles.qtyBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.qtyValue}>{quantity}</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setQuantity(q => Math.min(flor.stock || 10, q + 1))}
              >
                <Text style={styles.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>

            {/* Subtotal */}
            <View style={styles.subtotalRow}>
              <Text style={styles.subtotalLabel}>Subtotal:</Text>
              <Text style={styles.subtotalValue}>
                ${(parseFloat(flor.precio) * quantity).toFixed(2)} MXN
              </Text>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.addBtn, (addingToCart || flor.stock <= 0) && styles.addBtnDisabled]}
              onPress={handleAddToCart}
              disabled={addingToCart || flor.stock <= 0}
            >
              {addingToCart
                ? <ActivityIndicator color="#FFF" />
                : <Text style={styles.addBtnText}>
                    {flor.stock > 0 ? '🛒 Agregar al Carrito' : 'Producto Agotado'}
                  </Text>
              }
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { paddingBottom: 30 },
  imageBox: { height: 280, position: 'relative' },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: {
    flex: 1, backgroundColor: Colors.primaryLight,
    justifyContent: 'center', alignItems: 'center',
  },
  favBtn: {
    position: 'absolute', top: 14, right: 14,
    backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 22,
    padding: 6,
  },
  backBtn: {
    position: 'absolute', top: 14, left: 14,
    backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  backText: { fontSize: 13, fontWeight: '700', color: Colors.primaryDark },
  card: {
    margin: 16, backgroundColor: '#FFF', borderRadius: 20,
    padding: 20, borderWidth: 1, borderColor: Colors.borderLight,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
  },
  name: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, marginBottom: 10 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  price: { fontSize: 20, fontWeight: '800', color: Colors.primary },
  usdBadge: {
    backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 10, borderWidth: 1, borderColor: '#A5D6A7',
  },
  usdText: { fontSize: 12, fontWeight: '700', color: '#2E7D32' },
  usdApi: { fontSize: 8, color: '#4CAF50' },
  stockRow: { marginBottom: 12 },
  stockBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  inStock: { backgroundColor: Colors.successBackground },
  outStock: { backgroundColor: Colors.errorBackground },
  stockText: { fontSize: 11, fontWeight: '700' },
  inStockText: { color: Colors.success },
  outStockText: { color: Colors.error },
  descBox: { marginBottom: 12 },
  descTitle: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 },
  desc: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  tag: {
    backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 10, borderWidth: 1, borderColor: Colors.border,
  },
  tagText: { fontSize: 11, color: Colors.primaryDark, fontWeight: '600' },
  cartForm: {
    backgroundColor: Colors.background, borderRadius: 14,
    padding: 16, borderWidth: 1, borderColor: Colors.borderLight, marginTop: 4,
  },
  cartFormTitle: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary, marginBottom: 14 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  qtyLabel: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  qtyBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryLight,
    justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  qtyBtnText: { fontSize: 20, fontWeight: '700', color: Colors.primaryDark },
  qtyValue: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, minWidth: 30, textAlign: 'center' },
  subtotalRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16, paddingTop: 10,
    borderTopWidth: 1, borderTopColor: Colors.borderLight,
  },
  subtotalLabel: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  subtotalValue: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  addBtn: {
    backgroundColor: Colors.primary, borderRadius: 14,
    paddingVertical: 14, alignItems: 'center', justifyContent: 'center',
  },
  addBtnDisabled: { opacity: 0.55 },
  addBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});

export default FlowerDetailScreen;

