import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, H, P, Row, Title } from '../components/ui';
import { C, R } from '../theme';
import { useStore } from '../store';
import { pretty } from '../dates';
import { getInsights } from '../insights';
import Icon, { IconBadge } from '../components/Icon';

// Simple bar chart made from Views (no chart library needed).
// bars: [{ key, label, value, color }]; avg draws a dotted line at that value.
function BarChart({ bars, max, height = 130, avg }) {
  const scale = (v) => Math.max((v / max) * height, v > 0 ? 6 : 2);
  return (
    <View>
      <View style={[s.chartArea, { height: height + 22 }]}>
        {avg ? (
          <View style={[s.avgLine, { bottom: scale(avg) }]} pointerEvents="none" />
        ) : null}
        {bars.map((b) => (
          <View key={b.key} style={s.col}>
            <Text style={[s.barValue, { color: b.color }]}>{b.value}</Text>
            <View style={[s.bar, { height: scale(b.value), backgroundColor: b.color }]} />
          </View>
        ))}
      </View>
      <View style={s.labels}>
        {bars.map((b) => (
          <Text key={b.key} style={s.barLabel} numberOfLines={1}>
            {b.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

function Tile({ icon, value, unit, label }) {
  return (
    <View style={s.tile}>
      <IconBadge name={icon} size={17} box={34} />
      <Text style={s.tileValue}>
        {value}
        {unit ? <Text style={s.tileUnit}> {unit}</Text> : null}
      </Text>
      <Text style={s.tileLabel}>{label}</Text>
    </View>
  );
}

function Legend({ items }) {
  return (
    <Row style={{ flexWrap: 'wrap', gap: 14, marginTop: 10 }}>
      {items.map(([color, text]) => (
        <Row key={text} style={{ gap: 6 }}>
          <View style={[s.dot, { backgroundColor: color }]} />
          <Text style={s.legend}>{text}</Text>
        </Row>
      ))}
    </Row>
  );
}

function Empty({ icon, text, action, onPress }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 8 }}>
      <Icon name={icon} size={30} color={C.faint} />
      <P style={{ textAlign: 'center', marginTop: 8, marginBottom: action ? 12 : 0 }}>{text}</P>
      {action ? <Button small kind="soft" label={action} onPress={onPress} /> : null}
    </View>
  );
}

const painColor = (v) => (v >= 7 ? C.redInk : v >= 4 ? '#E8A33D' : '#4FB286');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function InsightsScreen({ stats, goTo }) {
  const { data } = useStore();
  const ins = useMemo(() => getInsights(data.periods, data.logs, stats.avgPeriod), [data.periods, data.logs, stats.avgPeriod]);

  if (!ins.periodsLogged) {
    return (
      <ScrollView contentContainerStyle={s.wrap}>
        <Title style={{ marginBottom: 6 }}>Insights</Title>
        <P style={{ marginBottom: 16 }}>Your patterns will show up here once you start logging.</P>
        <Card>
          <Empty icon="stats-chart-outline" text="Log your period dates to see your cycle history, pain trend and common symptoms." action="Add period dates" onPress={() => goTo('calendar')} />
        </Card>
      </ScrollView>
    );
  }

  const cycleBars = ins.cycles.map((g) => ({ key: g.from, label: g.label, value: g.days, color: g.normal ? C.rose : '#E8A33D' }));
  const lengthBars = ins.lengths.map((p) => ({ key: p.start, label: p.label, value: p.days, color: p.days > 7 ? '#E8A33D' : C.plum }));
  const painBars = ins.pain.map((p) => ({ key: p.start, label: p.label, value: p.max, color: painColor(p.max) }));
  const lastPain = ins.pain.length ? ins.pain[ins.pain.length - 1].max : 0;
  const topSymptom = ins.symptoms[0] ? ins.symptoms[0].days : 1;

  const trend = {
    up: { icon: 'trending-up', color: C.redInk, text: 'Your pain has been getting worse over the last few cycles.' },
    down: { icon: 'trending-down', color: C.mintInk, text: 'Good news – your pain has been easing over the last few cycles.' },
    steady: { icon: 'remove', color: C.sub, text: 'Your pain has stayed about the same over the last few cycles.' },
  }[ins.painTrend];

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Title style={{ marginBottom: 6 }}>Insights</Title>
      <P style={{ marginBottom: 16 }}>Patterns from what you’ve logged. Everything stays on your phone.</P>

      <View style={s.tiles}>
        <Tile icon="repeat" value={ins.avgCycle ?? '–'} unit={ins.avgCycle ? 'days' : ''} label="Average cycle" />
        <Tile icon="water" value={ins.avgLength ?? '–'} unit={ins.avgLength ? 'days' : ''} label="Average period" />
        <Tile icon="swap-vertical" value={ins.shortest ? (ins.shortest === ins.longest ? ins.shortest : `${ins.shortest}–${ins.longest}`) : '–'} unit={ins.shortest ? 'days' : ''} label="Shortest – longest" />
        <Tile icon="calendar" value={ins.periodsLogged} label={ins.periodsLogged === 1 ? 'Period logged' : 'Periods logged'} />
      </View>

      <Card>
        <H icon="bar-chart">Cycle length</H>
        {cycleBars.length ? (
          <>
            <P style={{ marginBottom: 14, fontSize: 13 }}>Days from the start of one period to the next. Last {plural(cycleBars.length, 'cycle')}{cycleBars.length > 1 ? ` · the line is your average (${ins.avgCycle} days)` : ''}.</P>
            <BarChart bars={cycleBars} max={Math.max(...cycleBars.map((b) => b.value), 35)} avg={cycleBars.length > 1 ? ins.avgCycle : null} />
            <Legend items={[[C.rose, '21–35 days (normal)'], ['#E8A33D', 'Shorter or longer']]} />
            {ins.regularity ? (
              <View style={[s.note, { backgroundColor: ins.regularity === 'regular' ? C.mint : C.amber }]}>
                <Icon name={ins.regularity === 'regular' ? 'checkmark-circle' : 'information-circle'} size={18} color={ins.regularity === 'regular' ? C.mintInk : C.amberInk} />
                <Text style={[s.noteText, { color: ins.regularity === 'regular' ? C.mintInk : C.amberInk }]}>
                  {ins.variation === 0
                    ? 'Your cycle is regular – the same length every time.'
                    : `Your cycle is ${ins.regularity} – it changes by ${plural(ins.variation, 'day')}.`}
                  {ins.regularity === 'irregular' ? ' Worth mentioning to your doctor.' : ''}
                </Text>
              </View>
            ) : null}
          </>
        ) : (
          <Empty icon="bar-chart-outline" text={`Log one more period to see your first cycle length. Your last one started on ${pretty(stats.last.start)}.`} />
        )}
      </Card>

      <Card>
        <H icon="water">Period length</H>
        {lengthBars.length ? (
          <>
            <P style={{ marginBottom: 14, fontSize: 13 }}>How many days you bled each time. Most periods last 3–7 days.{lengthBars.length > 1 ? ` The line is your average (${ins.avgLength} days).` : ''}</P>
            <BarChart bars={lengthBars} max={Math.max(...lengthBars.map((b) => b.value), 8)} height={90} avg={lengthBars.length > 1 ? ins.avgLength : null} />
          </>
        ) : (
          <Empty icon="water-outline" text="Once your current period ends, its length will show here." />
        )}
      </Card>

      <Card>
        <H icon="pulse">Pain trend</H>
        {painBars.length ? (
          <>
            <P style={{ marginBottom: 14, fontSize: 13 }}>The worst pain you logged in each cycle (0–10).</P>
            <BarChart bars={painBars} max={10} height={100} />
            <Legend items={[['#4FB286', 'Mild 0–3'], ['#E8A33D', 'Moderate 4–6'], [C.redInk, 'Severe 7–10']]} />
            {trend ? (
              <Row style={{ marginTop: 12, alignItems: 'flex-start' }}>
                <Icon name={trend.icon} size={20} color={trend.color} />
                <P style={{ flex: 1, color: C.ink }}>{trend.text}</P>
              </Row>
            ) : (
              <P style={{ marginTop: 12, fontSize: 13 }}>Log pain for a few more cycles to see if it’s getting better or worse.</P>
            )}
            {lastPain >= 7 || ins.painTrend === 'up' ? (
              <View style={[s.note, { backgroundColor: C.red }]}>
                <Icon name="medkit" size={18} color={C.redInk} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.noteText, { color: C.redInk }]}>Period pain that stops you from daily life isn’t something you have to live with. A gynaecologist can help.</Text>
                  <Button small kind="danger" icon="call" label="My doctors" style={{ alignSelf: 'flex-start', marginTop: 10 }} onPress={() => goTo('doctors')} />
                </View>
              </View>
            ) : null}
          </>
        ) : (
          <Empty icon="pulse-outline" text="Log your pain on period days to see how it changes over time." action="Log today" onPress={() => goTo('today')} />
        )}
      </Card>

      <Card>
        <H icon="list">Most common symptoms</H>
        {ins.symptoms.length ? (
          <>
            <P style={{ marginBottom: 14, fontSize: 13 }}>
              Days you ticked each symptom{ins.cycles.length ? ' in your last few cycles' : ''}.
            </P>
            {ins.symptoms.map((sym, i) => (
              <View key={sym.name} style={{ marginBottom: 12 }}>
                <Row style={{ justifyContent: 'space-between', marginBottom: 5 }}>
                  <Text style={s.symName}>{sym.name}</Text>
                  <Text style={s.symDays}>{plural(sym.days, 'day')}</Text>
                </Row>
                <View style={s.track}>
                  <View style={[s.fill, { width: `${Math.max((sym.days / topSymptom) * 100, 6)}%`, opacity: 1 - i * 0.13 }]} />
                </View>
              </View>
            ))}
          </>
        ) : (
          <Empty icon="list-outline" text="Tick symptoms like cramps or headache in your daily log and they’ll be counted here." action="Log today" onPress={() => goTo('today')} />
        )}
      </Card>

      <P style={{ fontSize: 12, textAlign: 'center', marginTop: 4 }}>Insights are a guide, not a diagnosis. Talk to a doctor about anything that worries you.</P>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 40 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  tile: { width: '48%', flexGrow: 1, backgroundColor: C.card, borderRadius: R.md, padding: 14, gap: 6, shadowColor: '#5B2A4B', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  tileValue: { fontSize: 22, fontWeight: '800', color: C.ink, marginTop: 2 },
  tileUnit: { fontSize: 13, fontWeight: '600', color: C.sub },
  tileLabel: { fontSize: 12, fontWeight: '700', color: C.sub, textTransform: 'uppercase', letterSpacing: 0.4 },
  chartArea: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, borderBottomWidth: 1.5, borderBottomColor: C.line },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '100%', maxWidth: 34, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  barValue: { fontSize: 13, fontWeight: '800', marginBottom: 4 },
  labels: { flexDirection: 'row', gap: 10, marginTop: 6 },
  barLabel: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: C.sub },
  avgLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1.5, borderColor: C.ink, opacity: 0.35, zIndex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legend: { fontSize: 12, color: C.sub, fontWeight: '600' },
  note: { flexDirection: 'row', gap: 8, borderRadius: R.md, padding: 12, marginTop: 14, alignItems: 'flex-start' },
  noteText: { flex: 1, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  symName: { fontSize: 15, fontWeight: '700', color: C.ink },
  symDays: { fontSize: 13, fontWeight: '600', color: C.sub },
  track: { height: 10, borderRadius: 5, backgroundColor: C.roseSoft, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: C.rose },
});
