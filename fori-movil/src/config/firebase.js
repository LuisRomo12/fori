// ============================================================
//  Firebase Configuration for Fori Móvil
//  Cloud Service 1: Firebase Firestore (Favorites/Wishlist)
//  Cloud Service 2: Firebase Cloud Messaging (Push Notifications)
// ============================================================

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDKGoFUAr6tI0sz5pvHupbnaupG7GDNAQs",
  authDomain: "fori-movil.firebaseapp.com",
  projectId: "fori-movil",
  storageBucket: "fori-movil.firebasestorage.app",
  messagingSenderId: "83466955733",
  appId: "1:83466955733:web:04bacae449d3cd4dc56b5c",
  measurementId: "G-VC95BJTJE9"
};

// Initialize Firebase (guard against double-init in hot reload)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Firestore database instance
export const db = getFirestore(app);

export default app;
