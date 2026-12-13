import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FOOD_APPS } from '../config';
import { openApp } from '../actions';
import { shadow } from '../theme';
import Icon from './Icon';

// Two big buttons: tap → Zomato / Swiggy app opens, she picks whatever she feels like.
export default function FoodButtons() {
  return (
    <View style={s.row}>
      {FOOD_APPS.map((a) => (
        <Pressable
          key={a.id}
          onPress={() => openApp(a.app, a.web)}
          style={({ pressed }) => [s.btn, { backgroundColor: a.color }, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}
          accessibilityRole="button"
          accessibilityLabel={`Order food on ${a.name}`}
        >
          <View style={s.iconBox}>
            <Icon name="restaurant" size={20} color={a.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name} numberOfLines={1} adjustsFontSizeToFit>{a.name}</Text>
            <Text style={s.sub} numberOfLines={1}>Order food</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 10, ...shadow },
  iconBox: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  name: { color: '#fff', fontSize: 17, fontWeight: '800' },
  sub: { color: '#FFE9E3', fontSize: 12, fontWeight: '600' },
});
