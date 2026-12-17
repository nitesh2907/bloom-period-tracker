import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from './src/store';
import { autoEndDue, getStats } from './src/cycle';
import { C } from './src/theme';
import { Button, H, P } from './src/components/ui';
import HomeScreen from './src/screens/HomeScreen';
import CalendarScreen from './src/screens/CalendarScreen';
import TodayScreen from './src/screens/TodayScreen';
import InsightsScreen from './src/screens/InsightsScreen';
import PadsScreen from './src/screens/PadsScreen';
import DoctorsScreen from './src/screens/DoctorsScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import { scheduleCycleReminders, setupNotifications } from './src/notifications';
import { checkForUpdate, currentVersion } from './src/updates';
import { endPeriod, openLink } from './src/actions';
import { WHATS_NEW } from './src/config';
import Icon, { IconBadge } from './src/components/Icon';

const TABS = [
  { id: 'home', label: 'Home', icon: 'flower' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'today', label: 'Log', icon: 'create' },
  { id: 'insights', label: 'Insights', icon: 'stats-chart' },
  { id: 'pads', label: 'Shop', icon: 'bag-handle' },
  { id: 'doctors', label: 'Doctors', icon: 'medkit' },
];
const TAB_IDS = TABS.map((t) => t.id);
const SCREENS = { home: HomeScreen, calendar: CalendarScreen, today: TodayScreen, insights: InsightsScreen, pads: PadsScreen, doctors: DoctorsScreen };
const nativeDriver = Platform.OS !== 'web';

function Main() {
  const { data, update, ready } = useStore();
  const [tab, setTab] = useState('home');
  const [logDate, setLogDate] = useState(null); // which day the Log screen edits (null = today)
  const [updateInfo, setUpdateInfo] = useState(null);
  const [whatsNew, setWhatsNew] = useState(false);
  const lastCheck = useRef(0);
  const [tick, setTick] = useState(0); // bumps when she returns to the app, so "today" is fresh
  // Swipe left / right anywhere on a screen to move to the next / previous tab (like WhatsApp).
  // The next and previous pages sit beside the current one, so they slide in with her finger.
  const { width } = useWindowDimensions();
  const slide = useRef(new Animated.Value(0)).current;
  const live = useRef({});
  live.current = { tab, width, open: (t) => { if (t === 'today') setLogDate(null); setTab(t); } };
  const pan = useMemo(() => {
    const back = () => Animated.spring(slide, { toValue: 0, useNativeDriver: nativeDriver, bounciness: 0, speed: 20 }).start();
    return PanResponder.create({
      // Only take over for a clear sideways swipe, so normal up/down scrolling and taps still work.
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        const i = TAB_IDS.indexOf(live.current.tab);
        const atEdge = (g.dx > 0 && i === 0) || (g.dx < 0 && i === TAB_IDS.length - 1);
        slide.setValue(atEdge ? g.dx * 0.2 : g.dx); // first/last tab: just a small rubber-band pull
      },
      onPanResponderRelease: (_, g) => {
        const { tab: cur, width: w, open } = live.current;
        const dir = g.dx < 0 ? 1 : -1; // finger moves left → next tab
        const next = TAB_IDS[TAB_IDS.indexOf(cur) + dir];
        const farEnough = Math.abs(g.dx) > w * 0.22 || Math.abs(g.vx) > 0.45;
        if (!next || !farEnough) return back();
        Animated.timing(slide, { toValue: -dir * w, duration: 200, useNativeDriver: nativeDriver }).start(() => open(next));
      },
      onPanResponderTerminate: back,
    });
  }, [slide]);

  // The new page is now in the middle slot, so put the strip back to 0 in the same frame.
  useLayoutEffect(() => {
    slide.setValue(0);
  }, [tab, slide]);

  const stats = useMemo(() => getStats(data.periods, data.settings), [data.periods, data.settings, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ask for notification permission once the user has finished onboarding.
  useEffect(() => {
    if (ready && data.onboarded) setupNotifications();
  }, [ready, data.onboarded]);

  // Auto mode: once her period has lasted its set number of days, close it by itself.
  // Runs on launch, whenever periods/settings change and when she comes back to the app.
  useEffect(() => {
    if (!ready) return;
    const due = autoEndDue(data.periods, data.settings, stats.avgPeriod);
    if (due) endPeriod(update, due.start, due.end, true);
  }, [ready, data.periods, data.settings, stats.avgPeriod, update, tick]);

  // Re-plan reminders whenever the prediction, the open period or pad stock changes.
  const autoEndOn = stats.status.kind === 'period' ? stats.status.autoEndOn : null;
  useEffect(() => {
    if (!ready || !data.onboarded) return;
    scheduleCycleReminders({ nextStart: stats.nextStart, avgPeriod: stats.avgPeriod, avgCycle: stats.avgCycle, settings: data.settings, pads: data.pads, autoEndOn });
  }, [ready, data.onboarded, stats.nextStart, stats.avgPeriod, stats.avgCycle, autoEndOn, data.pads.count, data.pads.perDay, data.settings]);

  // Look for a new app version. Quiet = launch / coming back to the app (respects "Later").
  const runUpdateCheck = useCallback(
    async (quiet = true) => {
      lastCheck.current = Date.now();
      const info = await checkForUpdate();
      if (info && (!quiet || info.mandatory || info.version !== data.settings.dismissedVersion)) setUpdateInfo(info);
      return info;
    },
    [data.settings.dismissedVersion],
  );

  useEffect(() => {
    if (ready) runUpdateCheck(true);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // When she comes back to the app: refresh "today" (so the period can auto-end) and re-check updates (at most every 3 hours).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      setTick((n) => n + 1);
      if (Date.now() - lastCheck.current > 3 * 3600 * 1000) runUpdateCheck(true);
    });
    return () => sub.remove();
  }, [runUpdateCheck]);

  // First launch after an update → show "What's new" once.
  useEffect(() => {
    if (!ready || !data.onboarded) return;
    const seen = data.settings.lastSeenVersion;
    if (seen === currentVersion) return;
    if (seen) setWhatsNew(true);
    update((d) => ({ ...d, settings: { ...d.settings, lastSeenVersion: currentVersion } }));
  }, [ready, data.onboarded]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!data.onboarded) return <OnboardingScreen />;

  // goTo('today', '2026-12-01') opens the Log screen on that date.
  const goTo = (t, date) => {
    if (t === 'today') setLogDate(date || null);
    setTab(t);
  };
  const screenProps = { stats, goTo, logDate, setLogDate, checkUpdates: runUpdateCheck };
  // Current page in the middle, previous page to the left, next page to the right.
  const at = TAB_IDS.indexOf(tab);
  const pages = [-1, 0, 1].map((o) => ({ o, id: TAB_IDS[at + o] })).filter((x) => x.id);

  return (
    <SafeAreaView style={s.root} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View style={{ flex: 1, transform: [{ translateX: slide }] }} {...pan.panHandlers}>
          {pages.map(({ o, id }) => {
            const Page = SCREENS[id];
            return (
              <View key={id} style={[StyleSheet.absoluteFill, { left: o * width, right: -o * width }]} pointerEvents={o === 0 ? 'auto' : 'none'}>
                <Page {...screenProps} />
              </View>
            );
          })}
        </Animated.View>
      </KeyboardAvoidingView>
      <SafeAreaView edges={['bottom']} style={s.tabBar}>
        <View style={s.tabs}>
          {TABS.map((t) => {
            const on = t.id === tab;
            return (
              <Pressable key={t.id} style={s.tab} onPress={() => goTo(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <View style={[s.tabIcon, on && s.tabIconOn]}>
                  <Icon name={on ? t.icon : `${t.icon}-outline`} size={22} color={on ? C.rose : C.sub} />
                </View>
                <Text style={[s.tabLabel, on && { color: C.rose }]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>

      <Modal visible={!!updateInfo} transparent animationType="fade" onRequestClose={() => !updateInfo?.mandatory && setUpdateInfo(null)}>
        <View style={s.backdrop}>
          <View style={s.sheet}>
            <View style={{ alignItems: 'center', marginBottom: 10 }}>
              <IconBadge name="sparkles" size={30} box={64} />
            </View>
            <H style={{ textAlign: 'center', fontSize: 20 }}>Update available</H>
            <P style={{ textAlign: 'center', marginBottom: 6 }}>
              Version {updateInfo?.version} is ready (you have {currentVersion}).
            </P>
            <P style={{ textAlign: 'center', marginBottom: 18 }}>{updateInfo?.message}</P>
            <Button label="Update now" icon="cloud-download" onPress={() => openLink(updateInfo.url)} />
            {!updateInfo?.mandatory && (
              <Button
                kind="ghost"
                label="Later"
                style={{ marginTop: 10, borderWidth: 0 }}
                onPress={() => {
                  update((d) => ({ ...d, settings: { ...d.settings, dismissedVersion: updateInfo.version } }));
                  setUpdateInfo(null);
                }}
              />
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={whatsNew && !updateInfo} transparent animationType="fade" onRequestClose={() => setWhatsNew(false)}>
        <View style={s.backdrop}>
          <View style={s.sheet}>
            <View style={{ alignItems: 'center', marginBottom: 10 }}>
              <IconBadge name="gift" size={30} box={64} />
            </View>
            <H style={{ textAlign: 'center', fontSize: 20 }}>What’s new in Bloom {currentVersion}</H>
            {WHATS_NEW.map((line) => (
              <View key={line} style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <Icon name="checkmark-circle" size={18} color={C.rose} style={{ marginTop: 1 }} />
                <P style={{ flex: 1 }}>{line}</P>
              </View>
            ))}
            <Button label="Got it" style={{ marginTop: 10 }} onPress={() => setWhatsNew(false)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <Main />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
  tabBar: { backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line },
  tabs: { flexDirection: 'row', paddingTop: 6, paddingBottom: 4 },
  tab: { flex: 1, alignItems: 'center' },
  tabIcon: { width: 48, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tabIconOn: { backgroundColor: C.roseSoft },
  tabLabel: { fontSize: 11, fontWeight: '700', color: C.sub, marginTop: 2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(43,26,34,0.45)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: '#fff', borderRadius: 28, padding: 24 },
});
