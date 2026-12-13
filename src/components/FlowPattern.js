import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, H, P, Row } from './ui';
import { C } from '../theme';
import { pretty } from '../dates';
import { sortedPeriods } from '../cycle';
import { FLOW_COLOR, FLOW_NAME, FLOW_LEVEL, daysOfPeriod, entriesOf, flowInsights, minutesOf } from '../flow';
import Icon from './Icon';

// Shows each day of a period as a 24-hour line with a coloured dot for every flow entry,
// so she can see "heavy in the morning, light by night" at a glance.
export default function FlowPattern({ logs, periods, avgPeriod, onOpenDay }) {
  const list = sortedPeriods(periods);
  const [back, setBack] = useState(0); // 0 = latest period
  const p = list[list.length - 1 - back];
  const days = p ? daysOfPeriod(p, avgPeriod) : [];
  const { insights, timed } = useMemo(() => flowInsights(logs, periods, avgPeriod), [logs, periods, avgPeriod]);

  if (!p) return null;

  return (
    <Card>
      <H icon="analytics">My flow pattern</H>
      <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <Pressable onPress={() => setBack(back + 1)} disabled={back >= list.length - 1} hitSlop={10} accessibilityLabel="Older period">
          <Icon name="chevron-back" size={22} color={back >= list.length - 1 ? C.line : C.rose} />
        </Pressable>
        <Text style={s.period}>Period from {pretty(p.start, true)}</Text>
        <Pressable onPress={() => setBack(back - 1)} disabled={back === 0} hitSlop={10} accessibilityLabel="Newer period">
          <Icon name="chevron-forward" size={22} color={back === 0 ? C.line : C.rose} />
        </Pressable>
      </Row>

      <View style={s.axis}>
        <View style={{ width: 62 }} />
        <View style={s.axisLine}>
          {['12am', '6am', '12pm', '6pm', ''].map((t, i) => (
            <Text key={i} style={[s.axisText, { left: `${i * 25}%` }]}>{t}</Text>
          ))}
        </View>
      </View>

      {days.map((k, i) => {
        const entries = entriesOf(logs[k]);
        const untimed = entries.filter((e) => !e.time);
        return (
          <Pressable key={k} style={s.dayRow} onPress={() => onOpenDay && onOpenDay(k)}>
            <View style={{ width: 62 }}>
              <Text style={s.dayNum}>Day {i + 1}</Text>
              <Text style={s.dayDate}>{pretty(k)}</Text>
            </View>
            <View style={s.track}>
              {[25, 50, 75].map((x) => <View key={x} style={[s.grid, { left: `${x}%` }]} />)}
              {entries.filter((e) => e.time).map((e) => {
                const lv = FLOW_LEVEL[e.flow];
                const size = 8 + lv * 3;
                return (
                  <View
                    key={e.id}
                    style={[s.mark, { left: `${(minutesOf(e.time) / 1440) * 100}%`, width: size, height: size, borderRadius: size / 2, marginLeft: -size / 2, marginTop: -size / 2, backgroundColor: FLOW_COLOR[e.flow] }]}
                  />
                );
              })}
              {entries.length === 0 && <Text style={s.none}>not logged</Text>}
              {untimed.length > 0 && entries.length === untimed.length && <Text style={s.none}>{FLOW_NAME[untimed[0].flow]} (no time)</Text>}
            </View>
          </Pressable>
        );
      })}

      <Row style={{ flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {Object.keys(FLOW_COLOR).map((f) => (
          <Row key={f} style={{ gap: 4 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: FLOW_COLOR[f] }} />
            <Text style={s.legend}>{FLOW_NAME[f]}</Text>
          </Row>
        ))}
      </Row>

      <View style={s.insights}>
        {insights.length > 0 ? (
          insights.map((t) => (
            <Row key={t} style={{ alignItems: 'flex-start', gap: 8, marginBottom: 4 }}>
              <Icon name="bulb" size={16} color={C.plum} style={{ marginTop: 2 }} />
              <P style={{ flex: 1, color: C.plum }}>{t}</P>
            </Row>
          ))
        ) : (
          <P style={{ fontSize: 13 }}>
            {timed < 4 ? 'Log your flow 2–3 times a day during your period. After a few days Bloom will show your pattern here.' : 'Keep logging – your pattern will show up after more days.'}
          </P>
        )}
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  period: { fontSize: 14, fontWeight: '700', color: C.ink },
  axis: { flexDirection: 'row', height: 16 },
  axisLine: { flex: 1, position: 'relative' },
  axisText: { position: 'absolute', fontSize: 10, color: C.faint, marginLeft: -8 },
  dayRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: 1, borderTopColor: C.line },
  dayNum: { fontSize: 13, fontWeight: '800', color: C.plum },
  dayDate: { fontSize: 11, color: C.sub },
  track: { flex: 1, height: 28, backgroundColor: '#FFF1F3', borderRadius: 14, position: 'relative', justifyContent: 'center' },
  grid: { position: 'absolute', top: 4, bottom: 4, width: 1, backgroundColor: C.line },
  mark: { position: 'absolute', top: '50%', borderWidth: 1.5, borderColor: '#fff' },
  none: { fontSize: 11, color: C.faint, textAlign: 'center' },
  legend: { fontSize: 11, color: C.sub },
  insights: { marginTop: 12, backgroundColor: C.peach, borderRadius: 14, padding: 12 },
});
