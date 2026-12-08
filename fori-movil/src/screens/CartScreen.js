// ============================================================
//  CartScreen — Shopping cart
//  - Sends push notification on checkout (Firebase FCM - Cloud #2)
// ============================================================
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, SafeAreaView, Alert, RefreshControl, Image,
} from 'react-native';
import Colors from '../theme/colors';
import API_CONFIG from '../config/api';
import { useAuth } from '../context/AuthContext';
import { sendOrderConfirmationNotification, registerForPushNotificationsAsync } from '../api/firebase';

export const CartScreen = ({ navigation }) => {
  const { userToken } = useAuth();

  const [cart, setCart] = useState({ carrito_id: null, items: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [pushToken, setPushToken] = useState(null);

  useEffect(() => {
    loadCart();
    // Register for push notifications (FCM - Cloud Service #2)
    registerForPushNotificationsAsync().then(token => {
      if (token) setPushToken(token);
    });
  }, []);

  const loadCart = async () => {
    if (!userToken) { setLoading(false); return; }
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/user/carrito`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      if (!res.ok) throw new Error('Error cargando carrito');
      const data = await res.json();
      setCart(data);
    } catch (e) {
      console.error('loadCart:', e.message);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadCart();
    setRefreshing(false);
  }, [userToken]);

  const handleUpdateQuantity = async (itemId, newQty) => {
    if (newQty < 1) {
      handleRemoveItem(itemId);
      return;
    }
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/user/carrito/items/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ cantidad: newQty }),
      });
      if (res.ok) {
        setCart(prev => ({
          ...prev,
          items: prev.items.map(i => i.id === itemId ? { ...i, cantidad: newQty } : i),
        }));
      }
    } catch (e) {
      console.error('updateQuantity:', e.message);
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/user/carrito/items/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${userToken}` },
      });
      if (res.ok) {
        setCart(prev => ({
          ...prev,
          items: prev.items.filter(i => i.id !== itemId),
        }));
      }
    } catch (e) {
      console.error('removeItem:', e.message);
    }
  };

  const handleCheckout = async () => {
    if (cart.items.length === 0) return;

    Alert.alert(
      '🛍️ Confirmar Pedido',
      `¿Deseas confirmar tu pedido de ${cart.items.length} producto(s) por $${total.toFixed(2)} MXN?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            setCheckingOut(true);
            // Simulate order confirmation
            await new Promise(r => setTimeout(r, 1200));

            // Send FCM push notification (Cloud Service #2)
            await sendOrderConfirmationNotification(
              `${cart.items.length} producto(s) · $${total.toFixed(2)} MXN · Preparando tu pedido 🌸`
            );

            setCheckingOut(false);
            Alert.alert(
              '✅ ¡Pedido Confirmado!',
              'Tu pedido ha sido registrado. Recibirás una notificación de confirmación.',
              [{ text: 'Aceptar' }]
            );
          },
        },
      ]
    );
  };

  const total = cart.items.reduce((sum, item) => sum + item.precio * item.cantidad, 0);

  if (!userToken) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={{ fontSize: 48 }}>🔐</Text>
        <Text style={styles.emptyText}>Inicia sesión para ver tu carrito</Text>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Cargando carrito...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>🛍️ Mi Carrito</Text>
        {pushToken && (
          <View style={styles.fcmBadge}>
            <Text style={styles.fcmBadgeText}>🔔 FCM Activo</Text>
          </View>
        )}
      </View>

      <FlatList
        data={cart.items}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={{ fontSize: 56 }}>🛒</Text>
            <Text style={styles.emptyText}>Tu carrito está vacío</Text>
            <TouchableOpacity
              style={styles.shopBtn}
              onPress={() => navigation?.navigate('Catálogo')}
            >
              <Text style={styles.shopBtnText}>Ver Catálogo</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.itemCard}>
            {item.imagen && item.imagen.startsWith('data:image') ? (
              <Image source={{ uri: item.imagen }} style={styles.itemImage} resizeMode="cover" />
            ) : (
              <View style={styles.itemImagePlaceholder}>
                <Text style={{ fontSize: 28 }}>🌸</Text>
              </View>
            )}
            <View style={styles.itemInfo}>
              <Text style={styles.itemName} numberOfLines={1}>{item.nombre}</Text>
              <Text style={styles.itemPrice}>${parseFloat(item.precio).toFixed(2)} c/u</Text>
              <View style={styles.qtyRow}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => handleUpdateQuantity(item.id, item.cantidad - 1)}
                >
                  <Text style={styles.qtyBtnText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.qtyVal}>{item.cantidad}</Text>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => handleUpdateQuantity(item.id, item.cantidad + 1)}
                >
                  <Text style={styles.qtyBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.itemRight}>
              <Text style={styles.itemTotal}>
                ${(parseFloat(item.precio) * item.cantidad).toFixed(2)}
              </Text>
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => handleRemoveItem(item.id)}
              >
                <Text style={styles.removeBtnText}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListFooterComponent={cart.items.length > 0 ? (
          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total:</Text>
              <Text style={styles.totalValue}>${total.toFixed(2)} MXN</Text>
            </View>
            <TouchableOpacity
              style={[styles.checkoutBtn, checkingOut && styles.checkoutBtnDisabled]}
              onPress={handleCheckout}
              disabled={checkingOut}
            >
              {checkingOut
                ? <ActivityIndicator color="#FFF" />
                : <Text style={styles.checkoutBtnText}>✅ Confirmar Pedido</Text>
              }
            </TouchableOpacity>
            <Text style={styles.notifNote}>
              🔔 Recibirás una notificación push de confirmación (Firebase FCM)
            </Text>
          </View>
        ) : null}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background },
  loadingText: { marginTop: 10, color: Colors.textSecondary, fontSize: 13 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: '#FFF',
  },
  title: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  fcmBadge: {
    backgroundColor: '#FFF3E0', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 10, borderWidth: 1, borderColor: '#FFCC80',
  },
  fcmBadgeText: { fontSize: 10, fontWeight: '700', color: '#E65100' },
  list: { padding: 14, paddingBottom: 30 },
  emptyBox: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 15, color: Colors.textSecondary, marginTop: 10 },
  shopBtn: {
    marginTop: 16, backgroundColor: Colors.primary, borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 24,
  },
  shopBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  itemCard: {
    flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 16,
    marginBottom: 10, padding: 12, alignItems: 'center', gap: 12,
    borderWidth: 1, borderColor: Colors.borderLight,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  itemImage: { width: 72, height: 72, borderRadius: 12 },
  itemImagePlaceholder: {
    width: 72, height: 72, borderRadius: 12,
    backgroundColor: Colors.primaryLight, justifyContent: 'center', alignItems: 'center',
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: 2 },
  itemPrice: { fontSize: 11, color: Colors.textSecondary, marginBottom: 8 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryLight,
    justifyContent: 'center', alignItems: 'center',
  },
  qtyBtnText: { fontSize: 16, fontWeight: '700', color: Colors.primaryDark },
  qtyVal: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
  itemRight: { alignItems: 'flex-end', gap: 8 },
  itemTotal: { fontSize: 15, fontWeight: '800', color: Colors.primary },
  removeBtn: { padding: 4 },
  removeBtnText: { fontSize: 18 },
  footer: {
    backgroundColor: '#FFF', borderRadius: 20, padding: 20,
    borderWidth: 1, borderColor: Colors.borderLight, marginTop: 8,
  },
  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16,
    paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  totalLabel: { fontSize: 16, fontWeight: '700', color: Colors.textSecondary },
  totalValue: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  checkoutBtn: {
    backgroundColor: Colors.primary, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center', marginBottom: 10,
  },
  checkoutBtnDisabled: { opacity: 0.6 },
  checkoutBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  notifNote: { fontSize: 10, color: Colors.textMuted, textAlign: 'center' },
});

export default CartScreen;

