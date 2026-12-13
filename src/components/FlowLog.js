import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Chip, Field, H, P, Row } from './ui';
import { C } from '../theme';
import { FLOWS } from '../health';
import { FLOW_COLOR, FLOW_NAME, entriesOf, heaviest, nowTime, parseTime, prettyTime } from '../flow';
import { newId } from '../store';
import Icon from './Icon';

// Log flow many times in a day: pick the time, tap the flow. Each tap is saved as its own entry.
export default function FlowLog({ log, setLog, isToday, day }) {
  const [time, setTime] = useState(isToday ? nowTime() : '');
  const [error, setError] = useState('');
  useEffect(() => {
    setTime(isToday ? nowTime() : '');
    setError('');
  }, [day, isToday]);

  const entries = entriesOf(log);

  const save = (list) => setLog({ entries: list, flow: heaviest(list) });

  const add = (flow) => {
    setError('');
    let t = null;
    if (time.trim()) {
      t = parseTime(time);
      if (!t) return setError('Type the time like 9:30 or 9:30 pm');
    }
    const list = entries.filter((e) => e.id !== 'old' || e.time); // replace the old single-flow value
    if (t && list.some((e) => e.time === t)) {
      // Same time again = she's correcting it.
      save(list.map((e) => (e.time === t ? { ...e, flow } : e)));
    } else {
      save([...list, { id: newId(), time: t, flow }]);
    }
    if (isToday) setTime(nowTime());
  };

  const remove = (id) => save(entries.filter((e) => e.id !== id));

  return (
    <Card>
      <H icon="water">Blood flow</H>
      <P style={{ fontSize: 13, marginBottom: 10 }}>
        Log it every time you check – morning, afternoon, night. Bloom learns your pattern.
      </P>
      <Row style={{ alignItems: 'center', marginBottom: 4 }}>
        <Icon name="time-outline" size={18} color={C.sub} />
        <Text style={s.at}>Time</Text>
        <View style={{ width: 120 }}>
          <Field placeholder="e.g. 9:30 am" value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" containerStyle={{ marginBottom: 0 }} style={s.timeInput} />
        </View>
        {isToday && (
          <Pressable onPress={() => setTime(nowTime())} hitSlop={8}>
            <Text style={s.now}>Now</Text>
          </Pressable>
        )}
      </Row>
      {error ? <Text style={s.error}>{error}</Text> : null}
      <P style={{ fontSize: 13, marginTop: 8, marginBottom: 8 }}>Then tap how heavy it is:</P>
      <View style={s.wrapRow}>
        {FLOWS.map((f) => (
          <Chip key={f.id} label={f.label} sub={f.hint} onPress={() => add(f.id)} />
        ))}
      </View>

      {entries.length > 0 && (
        <View style={{ marginTop: 14 }}>
          <Text style={s.listTitle}>{isToday ? 'Today' : 'This day'} · {entries.length} {entries.length === 1 ? 'entry' : 'entries'}</Text>
          {entries.map((e) => (
            <View key={e.id} style={s.entry}>
              <Text style={s.time}>{prettyTime(e.time)}</Text>
              <View style={[s.dot, { backgroundColor: FLOW_COLOR[e.flow] }]} />
              <Text style={s.flow}>{FLOW_NAME[e.flow]}</Text>
              <Pressable onPress={() => remove(e.id)} hitSlop={10} accessibilityLabel={`Delete ${FLOW_NAME[e.flow]} at ${prettyTime(e.time)}`}>
                <Icon name="close-circle" size={20} color={C.faint} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  at: { fontSize: 14, fontWeight: '700', color: C.sub },
  timeInput: { paddingVertical: 8, fontSize: 15 },
  now: { color: C.rose, fontWeight: '800', fontSize: 14 },
  error: { color: C.redInk, marginTop: 6, fontWeight: '600' },
  listTitle: { fontSize: 12, fontWeight: '800', color: C.sub, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 4 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.line },
  time: { width: 76, fontSize: 15, fontWeight: '700', color: C.plum },
  dot: { width: 14, height: 14, borderRadius: 7 },
  flow: { flex: 1, fontSize: 15, color: C.ink, fontWeight: '600' },
});
