import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Button, Card, Field, H, P, Row } from './ui';
import { C } from '../theme';
import { useStore } from '../store';
import Icon from './Icon';

// Lets her set how many days her period lasts and type her own cycle length.
// Typed numbers are used instead of the automatic average until she resets them.
export default function CycleSettings({ stats }) {
  const { data, update } = useStore();
  const { customCycle, customPeriodLength } = data.settings;
  const [period, setPeriod] = useState(customPeriodLength ? String(customPeriodLength) : '');
  const [cycle, setCycle] = useState(customCycle ? String(customCycle) : '');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setPeriod(customPeriodLength ? String(customPeriodLength) : '');
    setCycle(customCycle ? String(customCycle) : '');
  }, [customCycle, customPeriodLength]);

  const save = () => {
    setError('');
    setMsg('');
    const p = period.trim() ? parseInt(period, 10) : null;
    const c = cycle.trim() ? parseInt(cycle, 10) : null;
    if (p !== null && (p < 1 || p > 15)) return setError('Period length should be between 1 and 15 days');
    if (c !== null && (c < 15 || c > 60)) return setError('Cycle length should be between 15 and 60 days');
    if (p !== null && c !== null && p >= c) return setError('Your period can’t be longer than your whole cycle');
    update((d) => ({ ...d, settings: { ...d.settings, customPeriodLength: p, customCycle: c } }));
    setMsg('Saved. Predictions now use your numbers.');
  };

  const reset = () => {
    update((d) => ({ ...d, settings: { ...d.settings, customPeriodLength: null, customCycle: null } }));
    setMsg('Back to automatic – Bloom will use the average from your history.');
    setError('');
  };

  return (
    <Card>
      <H icon="options">My cycle</H>
      <P style={{ marginBottom: 12 }}>
        Type your own numbers if you know them. Leave a box empty to let Bloom work it out from your history.
      </P>
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Period lasts (days)"
            placeholder={`auto: ${stats.autoPeriod}`}
            keyboardType="number-pad"
            maxLength={2}
            value={period}
            onChangeText={(t) => setPeriod(t.replace(/\D/g, ''))}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            label="Cycle length (days)"
            placeholder={`auto: ${stats.autoCycle}`}
            keyboardType="number-pad"
            maxLength={2}
            value={cycle}
            onChangeText={(t) => setCycle(t.replace(/\D/g, ''))}
          />
        </View>
      </Row>
      <P style={{ fontSize: 13, marginBottom: 12 }}>
        Cycle length = days from the first day of one period to the first day of the next (usually 21–35).
      </P>
      {error ? <Text style={s.error}>{error}</Text> : null}
      {msg ? (
        <Row style={{ gap: 6, marginBottom: 10 }}>
          <Icon name="checkmark-circle" size={16} color={C.mintInk} />
          <Text style={s.ok}>{msg}</Text>
        </Row>
      ) : null}
      <View style={s.autoBox}>
        <View style={{ flex: 1 }}>
          <Text style={s.autoTitle}>End my period automatically</Text>
          <Text style={s.autoSub}>
            {data.settings.autoEndPeriod !== false
              ? `On: after ${stats.avgPeriod} days Bloom marks it finished and counts down to the next one. You can still stop it early.`
              : 'Off: your period stays on until you tap “My period is over”.'}
          </Text>
        </View>
        <Switch
          value={data.settings.autoEndPeriod !== false}
          onValueChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, autoEndPeriod: v } }))}
          trackColor={{ true: C.rose, false: C.line }}
          thumbColor="#fff"
          accessibilityLabel="End my period automatically"
        />
      </View>
      <Row style={{ flexWrap: 'wrap' }}>
        <Button label="Save" icon="save" onPress={save} />
        {(customCycle || customPeriodLength) ? <Button kind="ghost" label="Use automatic" icon="refresh" onPress={reset} /> : null}
      </Row>
    </Card>
  );
}

const s = StyleSheet.create({
  error: { color: C.redInk, marginBottom: 10, fontWeight: '600' },
  ok: { color: C.mintInk, fontWeight: '600', flex: 1 },
  autoBox: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.roseSoft, borderRadius: 16, padding: 12, marginBottom: 14 },
  autoTitle: { fontSize: 15, fontWeight: '800', color: C.plum },
  autoSub: { fontSize: 13, color: C.sub, marginTop: 2, lineHeight: 18 },
});
