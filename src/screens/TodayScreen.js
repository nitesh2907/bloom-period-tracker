import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Chip, Field, H, P, Row, Title } from '../components/ui';
import Advice from '../components/Advice';
import { C } from '../theme';
import { FLOWS, SYMPTOMS, getAdvice, recentPainWarning } from '../health';
import { addDays, parseTyped, pretty, todayKey } from '../dates';
import { useStore } from '../store';
import Icon from '../components/Icon';

const PAIN_FACES = ['happy', 'happy', 'outline', 'outline', 'neutral', 'neutral', 'confused', 'sad', 'frown', 'cry', 'cry'].map((f) => `mci:emoticon-${f === 'outline' ? '' : f + '-'}outline`.replace('--', '-'));
const painColor = (n) => (n >= 8 ? C.redInk : n >= 5 ? C.rose : n > 0 ? '#F4A3B3' : C.mintInk);

export default function TodayScreen({ goTo, logDate, setLogDate }) {
  const { data, update } = useStore();
  const today = todayKey();
  const day = logDate && logDate <= today ? logDate : today;
  const isToday = day === today;
  const [typed, setTyped] = useState('');
  const [dateError, setDateError] = useState('');
  const saved = !!data.logs[day];
  const log = { flow: null, pain: 0, symptoms: [], note: '', ...(data.logs[day] || {}) };

  const goDay = (k) => {
    setDateError('');
    setLogDate(k === today ? null : k);
  };
  const jumpToTyped = () => {
    const k = parseTyped(typed);
    if (!k) return setDateError('Type the date like 05-12-2026');
    if (k > today) return setDateError('You can’t log a future date');
    setTyped('');
    goDay(k);
  };
  const clearLog = () =>
    update((d) => {
      const logs = { ...d.logs };
      delete logs[day];
      return { ...d, logs };
    });

  const setLog = (patch) => update((d) => ({ ...d, logs: { ...d.logs, [day]: { ...log, ...patch } } }));
  const toggleSymptom = (sym) => {
    const has = log.symptoms.includes(sym);
    setLog({ symptoms: has ? log.symptoms.filter((x) => x !== sym) : [...log.symptoms, sym] });
  };

  const advice = getAdvice(log);
  const last5 = [0, 1, 2, 3, 4].map((i) => addDays(day, -i));
  const painWarn = recentPainWarning(data.logs, last5);

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Title style={{ marginBottom: 12 }}>{isToday ? 'How are you today?' : 'How were you this day?'}</Title>

      <Card tone="rose">
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable onPress={() => goDay(addDays(day, -1))} hitSlop={12} accessibilityLabel="Previous day">
            <Icon name="chevron-back-circle" size={32} color={C.rose} />
          </Pressable>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={s.dayBig}>{pretty(day, true)}</Text>
            <Row style={{ gap: 4 }}>
              <Icon name={saved ? 'checkmark-circle' : 'ellipse-outline'} size={13} color={saved ? C.mintInk : C.sub} />
              <Text style={[s.saved, saved && { color: C.mintInk }]}>{isToday ? 'Today · ' : ''}{saved ? 'Log saved' : 'Nothing logged yet'}</Text>
            </Row>
          </View>
          <Pressable onPress={() => !isToday && goDay(addDays(day, 1))} hitSlop={12} disabled={isToday} accessibilityLabel="Next day">
            <Icon name="chevron-forward-circle" size={32} color={isToday ? C.faint : C.rose} />
          </Pressable>
        </Row>
        <Row style={{ alignItems: 'flex-start', marginTop: 12 }}>
          <View style={{ flex: 1 }}>
            <Field placeholder="Log another date: DD-MM-YYYY" value={typed} onChangeText={setTyped} keyboardType="numbers-and-punctuation" onSubmitEditing={jumpToTyped} style={s.dateInput} />
          </View>
          <Button small label="Go" icon="arrow-forward" onPress={jumpToTyped} style={{ marginTop: 4 }} />
        </Row>
        {dateError ? <Text style={s.error}>{dateError}</Text> : null}
        <Row style={{ flexWrap: 'wrap', gap: 8 }}>
          {!isToday && <Button small kind="soft" icon="today" label="Back to today" onPress={() => goDay(today)} />}
          <Button small kind="ghost" style={{ backgroundColor: '#fff' }} icon="calendar-outline" label="Pick on calendar" onPress={() => goTo('calendar')} />
        </Row>
      </Card>

      <Card>
        <H icon="water">Blood flow</H>
        <View style={s.wrapRow}>
          {FLOWS.map((f) => (
            <Chip key={f.id} label={f.label} sub={f.hint} selected={log.flow === f.id} onPress={() => setLog({ flow: log.flow === f.id ? null : f.id })} />
          ))}
        </View>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H icon="pulse">Pain level</H>
          <Row style={{ gap: 6, marginBottom: 8 }}>
            <Icon name={PAIN_FACES[log.pain]} size={26} color={painColor(log.pain)} />
            <Text style={s.painNow}>{log.pain}/10</Text>
          </Row>
        </Row>
        <View style={s.painRow}>
          {Array.from({ length: 11 }, (_, n) => (
            <Pressable
              key={n}
              onPress={() => setLog({ pain: n })}
              style={[s.painDot, n <= log.pain && n > 0 && { backgroundColor: n >= 8 ? C.redInk : n >= 5 ? C.rose : '#F4A3B3' }, n === log.pain && s.painSel]}
              accessibilityLabel={`Pain ${n} out of 10`}
            >
              <Text style={[s.painNum, n <= log.pain && n > 0 && { color: '#fff' }]}>{n}</Text>
            </Pressable>
          ))}
        </View>
        <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
          <Row style={{ gap: 4 }}>
            <Icon name="mci:emoticon-happy-outline" size={14} color={C.faint} />
            <Text style={s.scale}>No pain</Text>
          </Row>
          <Row style={{ gap: 4 }}>
            <Text style={s.scale}>Worst ever</Text>
            <Icon name="mci:emoticon-cry-outline" size={14} color={C.faint} />
          </Row>
        </Row>
      </Card>

      <Card>
        <H icon="list">Anything else?</H>
        <View style={s.wrapRow}>
          {SYMPTOMS.map((sym) => (
            <Chip key={sym} label={sym} selected={log.symptoms.includes(sym)} onPress={() => toggleSymptom(sym)} />
          ))}
        </View>
      </Card>

      <Card>
        <H icon="document-text">Note</H>
        <Field placeholder="Anything you want to remember about this day" value={log.note} onChangeText={(t) => setLog({ note: t })} multiline style={s.note} />
        {saved && (
          <Button small kind="ghost" icon="trash-outline" label="Clear this day’s log" onPress={clearLog} style={{ alignSelf: 'flex-start' }} />
        )}
      </Card>

      <H icon="sparkles" style={{ marginTop: 6, fontSize: 20 }}>{isToday ? 'For you today' : 'Tips for that day'}</H>
      <Advice advice={advice} extraWarnings={painWarn ? [painWarn] : []} doctor={data.doctors[0]} onAddDoctor={() => goTo('doctors')} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 40 },
  dayBig: { fontSize: 18, fontWeight: '800', color: C.plum },
  saved: { fontSize: 12, color: C.sub, fontWeight: '600' },
  dateInput: { paddingVertical: 9, fontSize: 15 },
  note: { minHeight: 70, textAlignVertical: 'top' },
  error: { color: C.redInk, marginTop: 4, marginBottom: 8, fontWeight: '600' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  painNow: { fontSize: 18, fontWeight: '800', color: C.plum },
  painRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 3 },
  painDot: { flex: 1, aspectRatio: 1, maxWidth: 34, borderRadius: 17, backgroundColor: C.roseSoft, alignItems: 'center', justifyContent: 'center' },
  painSel: { borderWidth: 2.5, borderColor: C.plum },
  painNum: { fontSize: 12, fontWeight: '700', color: C.plum },
  scale: { fontSize: 12, color: C.faint },
});
