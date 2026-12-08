// ============================================================
//  FlowerCard Component
//  Product card for catalog — shows price in MXN + USD badge
// ============================================================
import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Image,
} from 'react-native';
import Colors from '../theme/colors';
import { mxnToUsd } from '../api/currency';

export const FlowerCard = ({ flor, onPress, onToggleFavorite, isFavorite, usdRate }) => {
  const isOutOfStock = !flor.stock || flor.stock <= 0;
  const usdPrice = mxnToUsd(flor.precio, usdRate);

  return (
    <TouchableOpacity
      style={[styles.card, isOutOfStock && styles.cardDimmed]}
      onPress={() => onPress(flor)}
      activeOpacity={0.85}
    >
      {/* Product Image or Placeholder */}
      <View style={styles.imageContainer}>
        {flor.imagen_url && flor.imagen_url.startsWith('data:image') ? (
          <Image
            source={{ uri: flor.imagen_url }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.imagePlaceholderEmoji}>🌸</Text>
          </View>
        )}

        {/* Favorite Button (Firestore Cloud) */}
        <TouchableOpacity
          style={styles.favoriteBtn}
          onPress={() => onToggleFavorite && onToggleFavorite(flor)}
        >
          <Text style={styles.favoriteIcon}>{isFavorite ? '❤️' : '🤍'}</Text>
        </TouchableOpacity>

        {/* Stock badge */}
        {isOutOfStock && (
          <View style={styles.outOfStockBadge}>
            <Text style={styles.outOfStockText}>Agotado</Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{flor.nombre}</Text>

        {/* Price Row */}
        <View style={styles.priceRow}>
          <Text style={styles.price}>${parseFloat(flor.precio).toFixed(2)}</Text>
          {usdPrice && (
            <View style={styles.usdBadge}>
              <Text style={styles.usdText}>{usdPrice} USD</Text>
            </View>
          )}
        </View>

        {flor.stock > 0 && (
          <Text style={styles.stock}>Stock: {flor.stock}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    overflow: 'hidden',
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
    width: '48%',
    marginBottom: 14,
  },
  cardDimmed: {
    opacity: 0.65,
  },
  imageContainer: {
    position: 'relative',
    height: 130,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderEmoji: {
    fontSize: 44,
  },
  favoriteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 16,
    padding: 4,
  },
  favoriteIcon: {
    fontSize: 16,
  },
  outOfStockBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingVertical: 4,
    alignItems: 'center',
  },
  outOfStockText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
  },
  info: {
    padding: 10,
  },
  name: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  usdBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A5D6A7',
  },
  usdText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#2E7D32',
  },
  stock: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
});

export default FlowerCard;

