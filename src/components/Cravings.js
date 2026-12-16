import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Field, H, P, Row } from './ui';
import ShopButtons from './ShopButtons';
import FoodButtons from './FoodButtons';
import SavedChip from './SavedChip';
import { useStore, newId } from '../store';

const IDEAS = ['Pani Puri', 'Dark chocolate', 'Ice cream', 'Momos', 'Biryani', 'Pizza', 'Chips', 'Hot chocolate'];

// Her saved snacks & food. Tap one → Zomato / Swiggy open on that food so she can see the rates and order.
// compact = Zomato/Swiggy buttons + her saved list, no editing (used on Home).
export default function Cravings({ compact, onManage }) {
  const { data, update } = useStore();
  const list = data.cravings || [];
  const [text, setText] = useState('');
  const [pick, setPick] = useState(null);
  const [showGrocery, setShowGrocery] = useState(false);
  const chosen = list.find((c) => c.id === pick) || null;

  const choose = (id) => {
    setPick(id);
    setShowGrocery(false);
  };
  const add = (name) => {
    const n = (name ?? text).trim();
    if (!n) return;
    const exists = list.find((c) => c.name.toLowerCase() === n.toLowerCase());
    if (exists) {
      choose(exists.id);
    } else {
      const item = { id: newId(), name: n };
      update((d) => ({ ...d, cravings: [...(d.cravings || []), item] }));
      choose(item.id);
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
      <P style={{ marginBottom: 12 }}>
        {list.length ? 'Tap a saved snack to see its rates on Zomato or Swiggy.' : 'Order anything you feel like eating – it opens the app directly.'}
      </P>

      {list.length > 0 && (
        <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {list.map((c) => (
            <SavedChip key={c.id} label={c.name} icon="fast-food" selected={chosen?.id === c.id} onPress={() => choose(chosen?.id === c.id ? null : c.id)} onRemove={compact ? null : () => remove(c.id)} />
          ))}
        </Row>
      )}

      {chosen ? (
        <View>
          <P style={{ marginBottom: 10, fontWeight: '700' }}>Find “{chosen.name}”:</P>
          <FoodButtons query={chosen.name} />
          {showGrocery ? (
            <View style={{ marginTop: 12 }}>
              <ShopButtons product={chosen.name} />
            </View>
          ) : (
            <Button small kind="ghost" icon="basket" label="Or get it from Blinkit / Zepto / Instamart" onPress={() => setShowGrocery(true)} style={{ marginTop: 10, backgroundColor: '#fff' }} />
          )}
        </View>
      ) : (
        <FoodButtons />
      )}

      {compact && onManage && (
        <Button small kind="ghost" icon={list.length ? 'create-outline' : 'add'} label={list.length ? 'Edit my saved snacks' : 'Save my favourite snacks & food'} onPress={onManage} style={{ marginTop: 10, borderWidth: 0, alignSelf: 'flex-start' }} />
      )}

      {!compact && (
        <>
          <H icon="heart" style={{ marginTop: 18, fontSize: 15 }}>Save my snacks & food</H>
          <P style={{ marginBottom: 12, fontSize: 13 }}>Type what you like to eat on your period, e.g. Pani Puri. Next time just tap it.</P>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Field placeholder="e.g. Pani Puri" value={text} onChangeText={setText} onSubmitEditing={() => add()} returnKeyType="done" />
            </View>
            <Button label="Save" icon="add" onPress={() => add()} />
          </Row>
          <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
            {IDEAS.filter((i) => !list.some((c) => c.name.toLowerCase() === i.toLowerCase())).slice(0, 6).map((i) => (
              <SavedChip key={i} label={`+ ${i}`} onPress={() => add(i)} />
            ))}
          </Row>
        </>
      )}
    </Card>
  );
}
