import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Field, H, P, Row } from './ui';
import ShopButtons from './ShopButtons';
import FoodButtons from './FoodButtons';
import SavedChip from './SavedChip';
import { useStore, newId } from '../store';
import { openLink } from '../actions';
import { FOOD_ORDER_URL } from '../config';

const IDEAS = ['Dark chocolate', 'Ice cream', 'Chips', 'Hot chocolate', 'Momos', 'Pizza'];

// Her saved food cravings. Tap one → order it from Blinkit / Instamart / Zepto / BigBasket or Swiggy.
// compact = Zomato/Swiggy buttons + her saved list, no editing (used on Home).
export default function Cravings({ compact }) {
  const { data, update } = useStore();
  const list = data.cravings || [];
  const [text, setText] = useState('');
  const [pick, setPick] = useState(null);
  const chosen = list.find((c) => c.id === pick) || null;

  const add = (name) => {
    const n = (name ?? text).trim();
    if (!n) return;
    const exists = list.find((c) => c.name.toLowerCase() === n.toLowerCase());
    if (exists) {
      setPick(exists.id);
    } else {
      const item = { id: newId(), name: n };
      update((d) => ({ ...d, cravings: [...(d.cravings || []), item] }));
      setPick(item.id);
    }
    setText('');
  };
  const remove = (id) => {
    update((d) => ({ ...d, cravings: (d.cravings || []).filter((c) => c.id !== id) }));
    if (pick === id) setPick(null);
  };

  return (
    <Card tone={compact ? 'peach' : undefined}>
      <H icon="ice-cream">Craving something?</H>
      <P style={{ marginBottom: 12 }}>Order anything you feel like eating – it opens the app directly.</P>
      <FoodButtons />

      {!compact && (
        <>
          <H icon="heart" style={{ marginTop: 18, fontSize: 15 }}>My favourite cravings (optional)</H>
          <P style={{ marginBottom: 12, fontSize: 13 }}>Save snacks you often want, like chocolate or ice cream, to order them in 10 minutes.</P>
        </>
      )}
      {compact && list.length > 0 && <View style={{ height: 14 }} />}

      {list.length > 0 && (
        <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {list.map((c) => (
            <SavedChip key={c.id} label={c.name} icon="fast-food" selected={chosen?.id === c.id} onPress={() => setPick(chosen?.id === c.id && !compact ? null : c.id)} onRemove={compact ? null : () => remove(c.id)} />
          ))}
        </Row>
      )}

      {!compact && (
        <>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Field placeholder="e.g. Dairy Milk Silk" value={text} onChangeText={setText} onSubmitEditing={() => add()} returnKeyType="done" />
            </View>
            <Button label="Save" icon="add" onPress={() => add()} />
          </Row>
          {list.length === 0 && (
            <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
              {IDEAS.map((i) => (
                <SavedChip key={i} label={`+ ${i}`} onPress={() => add(i)} />
              ))}
            </Row>
          )}
        </>
      )}

      {chosen && (
        <View style={{ marginTop: 4 }}>
          <P style={{ marginBottom: 10 }}>Order “{chosen.name}”:</P>
          <ShopButtons product={chosen.name} />
          <Button small kind="ghost" icon="restaurant" label={`Find “${chosen.name}” on Swiggy restaurants`} onPress={() => openLink(FOOD_ORDER_URL(chosen.name))} style={{ marginTop: 10, backgroundColor: '#fff' }} />
        </View>
      )}
    </Card>
  );
}
