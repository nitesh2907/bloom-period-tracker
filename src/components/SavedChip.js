import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { C, R } from '../theme';
import Icon from './Icon';

// A tappable saved item (brand / craving) with a small × to remove it.
export default function SavedChip({ label, selected, onPress, onRemove, icon }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, selected && s.on]} accessibilityState={{ selected }} accessibilityRole="button">
      {icon ? <Icon name={icon} size={14} color={selected ? '#fff' : C.rose} /> : null}
      <Text style={[s.text, selected && { color: '#fff' }]} numberOfLines={1}>{label}</Text>
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={10} accessibilityLabel={`Remove ${label}`}>
          <Icon name="close-circle" size={17} color={selected ? '#FFD2DB' : C.faint} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingLeft: 12, paddingRight: 8, borderRadius: R.pill, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, maxWidth: '100%' },
  on: { backgroundColor: C.rose, borderColor: C.rose },
  text: { color: C.ink, fontWeight: '600', fontSize: 14, flexShrink: 1 },
});
