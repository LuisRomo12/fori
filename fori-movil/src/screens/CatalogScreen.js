// ============================================================
//  CatalogScreen — Main product catalog
//  - Loads flowers from FastAPI backend
//  - Integrates WeatherBanner (Open-Meteo API #1)
//  - Shows USD price via ExchangeRate-API (#3)
//  - Saves favorites to Firebase Firestore (Cloud #1)
// ============================================================
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, ActivityIndicator, RefreshControl,
  SafeAreaView, Alert, FlatList,
} from 'react-native';
import Colors from '../theme/colors';
import API_CONFIG from '../config/api';
import { useAuth } from '../context/AuthContext';
import FlowerCard from '../components/FlowerCard';
import WeatherBanner from '../components/WeatherBanner';
import { fetchMxnToUsdRate } from '../api/currency';
import { addFavorite, removeFavorite, fetchFavorites } from '../api/firebase';

export const CatalogScreen = ({ navigation }) => {
  const { userEmail, logout } = useAuth();

  const [flores, setFlores] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [usdRate, setUsdRate] = useState(null);
  const [favorites, setFavorites] = useState([]); // array of flor_ids

  // ── Load everything on mount ──────────────────────────────
  useEffect(() => {
    loadAll();
    fetchMxnToUsdRate().then(setUsdRate);
    if (userEmail) {
      fetchFavorites(userEmail).then(setFavorites);
    }
  }, []);

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([loadFlores(), loadCategorias()]);
    setLoading(false);
  };

  const loadFlores = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('q', searchQuery);
      if (selectedCat) params.append('category', selectedCat);

      const url = `${API_CONFIG.BASE_URL}/api/search?${params.toString()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Error cargando flores');
      const data = await res.json();
      setFlores(data);
    } catch (e) {
      console.error('loadFlores:', e.message);
    }
  };

  const loadCategorias = async () => {
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/categorias`);
      if (!res.ok) return;
      const data = await res.json();
      setCategorias(data);
    } catch (e) {
      console.error('loadCategorias:', e.message);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadFlores();
    setRefreshing(false);
  }, [searchQuery, selectedCat]);

  // Apply search/filter
  useEffect(() => {
    const timer = setTimeout(loadFlores, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedCat]);

  // ── Toggle favorite (Firestore Cloud) ────────────────────
  const handleToggleFavorite = async (flor) => {
    if (!userEmail) {
      Alert.alert('Inicia sesión', 'Para guardar favoritos debes iniciar sesión.');
      return;
    }
    const isFav = favorites.includes(flor.id);
    if (isFav) {
      const ok = await removeFavorite(userEmail, flor.id);
      if (ok) setFavorites(prev => prev.filter(id => id !== flor.id));
    } else {
      const ok = await addFavorite(userEmail, flor);
      if (ok) setFavorites(prev => [...prev, flor.id]);
    }
  };

  // ── Render ────────────────────────────────────────────────
  const renderHeader = () => (
    <View>
      {/* Top Brand Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brandName}>🌹 UT<Text style={styles.brandAccent}>FLOWER</Text></Text>
          <Text style={styles.subtitle}>Catálogo de Flores</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.7}>
          <Text style={styles.logoutBtnText}>Cerrar Sesión 🚪</Text>
        </TouchableOpacity>
      </View>

      {/* Weather Banner — API #1: Open-Meteo */}
      <WeatherBanner />

      {/* Search Field */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍  Buscar flores..."
          placeholderTextColor={Colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
      </View>

      {/* Category Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
        <TouchableOpacity
          style={[styles.catChip, selectedCat === '' && styles.catChipActive]}
          onPress={() => setSelectedCat('')}
        >
          <Text style={[styles.catChipText, selectedCat === '' && styles.catChipTextActive]}>
            Todas
          </Text>
        </TouchableOpacity>
        {categorias.map(cat => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.catChip, selectedCat === cat.nombre && styles.catChipActive]}
            onPress={() => setSelectedCat(cat.nombre === selectedCat ? '' : cat.nombre)}
          >
            <Text style={[styles.catChipText, selectedCat === cat.nombre && styles.catChipTextActive]}>
              {cat.nombre}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* API badges */}
      <View style={styles.apiBadges}>
        <View style={styles.apiBadge}><Text style={styles.apiBadgeText}>💱 ExchangeRate-API</Text></View>
        <View style={[styles.apiBadge, { backgroundColor: '#E3F2FD' }]}><Text style={[styles.apiBadgeText, { color: '#1565C0' }]}>🔥 Firebase Favoritos</Text></View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Cargando catálogo...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={flores}
        keyExtractor={item => String(item.id)}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>🌵</Text>
            <Text style={styles.emptyText}>No se encontraron flores</Text>
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
        renderItem={({ item }) => (
          <FlowerCard
            flor={item}
            usdRate={usdRate}
            isFavorite={favorites.includes(item.id)}
            onToggleFavorite={handleToggleFavorite}
            onPress={(flor) => navigation && navigation.navigate('FlowerDetail', { flor })}
          />
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background },
  loadingText: { marginTop: 10, color: Colors.textSecondary, fontSize: 13 },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoutBtn: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  logoutBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  brandName: {
    fontFamily: 'serif', fontSize: 20, fontWeight: '700',
    color: Colors.primaryDark, letterSpacing: 1.5,
  },
  brandAccent: { color: Colors.primary },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  searchRow: { paddingHorizontal: 16, marginBottom: 10 },
  searchInput: {
    backgroundColor: '#FFF', borderWidth: 1.2, borderColor: Colors.border,
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 14, color: Colors.textPrimary,
  },
  catScroll: { paddingLeft: 16, marginBottom: 10 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: '#FFF', borderWidth: 1, borderColor: Colors.border,
    marginRight: 8,
  },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catChipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  catChipTextActive: { color: '#FFF' },
  apiBadges: {
    flexDirection: 'row', gap: 6, paddingHorizontal: 16, marginBottom: 10,
  },
  apiBadge: {
    backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 10,
  },
  apiBadgeText: { fontSize: 9, fontWeight: '700', color: '#2E7D32' },
  list: { paddingHorizontal: 12, paddingBottom: 20 },
  row: { justifyContent: 'space-between' },
  emptyBox: { alignItems: 'center', paddingTop: 40 },
  emptyEmoji: { fontSize: 48 },
  emptyText: { color: Colors.textSecondary, fontSize: 14, marginTop: 10 },
});

export default CatalogScreen;

