import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { FOOD_APPS } from '../config';
import { openApp, openLink } from '../actions';
import { C, shadow } from '../theme';
import Icon from './Icon';

// Zomato / Swiggy buttons.
// No `query` → just open the app. With `query` (e.g. "Pani Puri") → search that food so she can see the rates.
// Swiggy opens straight on its search results. Zomato has no public search link, so we copy the
// name first – she taps Zomato's search bar and it's ready to paste.
export default function FoodButtons({ query }) {
  const [hint, setHint] = useState('');

  const go = async (a) => {
    if (!query) return openApp(a.app, a.web);
    try {
      await Clipboard.setStringAsync(query);
    } catch {
      // copying is only a helper – still open the app
    }
    if (a.search) {
      setHint(`Showing “${query}” on ${a.name}.`);
      return openLink(a.search(query));
    }
    setHint(`“${query}” is copied – tap the search bar in ${a.name} and paste it.`);
    return openApp(a.app, a.web);
  };

  return (
    <View>
      <View style={s.row}>
        {FOOD_APPS.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => go(a)}
            style={({ pressed }) => [s.btn, { backgroundColor: a.color }, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}
            accessibilityRole="button"
            accessibilityLabel={query ? `Search ${query} on ${a.name}` : `Order food on ${a.name}`}
          >
            <View>
              <Image source={a.logo} style={s.logo} resizeMode="cover" accessibilityIgnoresInvertColors />
              {query ? (
                <View style={[s.badge, { borderColor: a.color }]}>
                  <Icon name="search" size={10} color={a.color} />
                </View>
              ) : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1} adjustsFontSizeToFit>{a.name}</Text>
              <Text style={s.sub} numberOfLines={1}>{query ? 'See rates & order' : 'Order food'}</Text>
            </View>
          </Pressable>
        ))}
      </View>
      {hint ? (
        <View style={s.hint}>
          <Icon name="information-circle" size={15} color={C.plum} />
          <Text style={s.hintText}>{hint}</Text>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 10, ...shadow },
  logo: { width: 40, height: 40, borderRadius: 10, borderWidth: 2, borderColor: '#fff' },
  badge: { position: 'absolute', right: -5, bottom: -5, width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  name: { color: '#fff', fontSize: 17, fontWeight: '800' },
  sub: { color: '#FFE9E3', fontSize: 12, fontWeight: '600' },
  hint: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginTop: 10 },
  hintText: { flex: 1, color: C.plum, fontSize: 13, fontWeight: '600' },
});
