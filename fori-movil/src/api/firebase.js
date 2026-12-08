// ============================================================
//  Cloud Service 1: Firebase Firestore — Favorites / Wishlist
//  Cloud Service 2: Firebase Cloud Messaging — Push Notifications
// ============================================================
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';

// ─── FAVORITES (Firestore) ──────────────────────────────────

/**
 * Adds a flower to the user's cloud wishlist in Firestore.
 * Collection: users/{userEmail}/favorites/{florId}
 */
export const addFavorite = async (userEmail, flor) => {
  if (!userEmail || !flor?.id) return;
  try {
    const ref = doc(db, 'users', userEmail, 'favorites', String(flor.id));
    await setDoc(ref, {
      flor_id: flor.id,
      nombre: flor.nombre,
      precio: flor.precio,
      imagen_url: flor.imagen_url || null,
      addedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    console.error('Firestore addFavorite error:', error.message);
    return false;
  }
};

/**
 * Removes a flower from the user's cloud wishlist.
 */
export const removeFavorite = async (userEmail, florId) => {
  if (!userEmail || !florId) return;
  try {
    const ref = doc(db, 'users', userEmail, 'favorites', String(florId));
    await deleteDoc(ref);
    return true;
  } catch (error) {
    console.error('Firestore removeFavorite error:', error.message);
    return false;
  }
};

/**
 * Fetches all favorites for the given user from Firestore.
 * Returns an array of flor_id numbers.
 */
export const fetchFavorites = async (userEmail) => {
  if (!userEmail) return [];
  try {
    const colRef = collection(db, 'users', userEmail, 'favorites');
    const snapshot = await getDocs(colRef);
    return snapshot.docs.map(d => d.data().flor_id);
  } catch (error) {
    console.error('Firestore fetchFavorites error:', error.message);
    return [];
  }
};

// ─── PUSH NOTIFICATIONS (expo-notifications + FCM) ───────────

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Requests push notification permissions and returns the Expo push token.
 * On physical Android devices this also registers with FCM.
 */
export const registerForPushNotificationsAsync = async () => {
  if (!Device.isDevice) {
    console.warn('Push notifications require a physical device.');
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('fori-orders', {
      name: 'Pedidos Fori',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#c4536a',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Push notification permission denied.');
    return null;
  }

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync();
    return tokenData.data;
  } catch (e) {
    console.warn('Could not get push token:', e.message);
    return null;
  }
};

/**
 * Sends a local push notification simulating an order confirmation.
 * In production, this would be triggered from the backend via FCM.
 */
export const sendOrderConfirmationNotification = async (orderSummary) => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🌸 ¡Pedido Confirmado! — Fori Florería',
      body: orderSummary || 'Tu pedido ha sido recibido y está siendo preparado.',
      data: { screen: 'Cart' },
    },
    trigger: { seconds: 2 }, // fires 2s later to simulate async confirmation
  });
};

