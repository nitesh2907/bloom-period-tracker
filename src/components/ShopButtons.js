import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SHOPS } from '../config';
import { openLink } from '../actions';
import { C, shadow } from '../theme';
import Icon from './Icon';

export default function ShopButtons({ product }) {
  return (
    <View style={s.grid}>
      {SHOPS.map((shop) => (
        <Pressable
          key={shop.id}
          onPress={() => openLink(shop.url(product))}
          style={({ pressed }) => [s.btn, { borderColor: shop.color }, pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }]}
          accessibilityRole="button"
          accessibilityLabel={`Order ${product} on ${shop.name}`}
        >
          <Image source={shop.logo} style={s.logo} resizeMode="contain" />
          <View style={{ flex: 1 }}>
            <Text style={s.name} numberOfLines={1} adjustsFontSizeToFit>{shop.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 }}>
              <Icon name="flash" size={11} color={C.sub} />
              <Text style={s.sub}>~10 min</Text>
            </View>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  btn: {
    flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: C.card, borderRadius: 16, borderWidth: 1.5, padding: 10, ...shadow,
  },
  logo: { width: 44, height: 44, borderRadius: 11 },
  name: { fontSize: 14, fontWeight: '800', color: C.ink },
  sub: { fontSize: 11, color: C.sub },
});
