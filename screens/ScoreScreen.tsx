import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Result } from '../data/results';
import type { HomeStackParamList } from '../navigation/types';
import { getJSON, RESULTS_KEY, setJSON } from '../storage/storage';
import { sendResult } from '../api/remote';
import { FONTS } from '../theme';
import { useIsOnline } from '../api/network';
import { useOfflineMode } from '../api/offline';

type Props = NativeStackScreenProps<HomeStackParamList, 'Score'>;

export default function ScoreScreen({ route, navigation }: Props) {
  const [nick, setNick] = useState('');
  const sendingRef = useRef(false);
  const sentRef = useRef(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const resultId = useRef(`${Date.now()}-${route.params.testId}`);
  const testName = route.params.testName;
  const [status, setStatus] = useState('Wpisz pseudonim, aby zapisać i wysłać wynik.');
  const online = useIsOnline();
  const [offlineMode] = useOfflineMode();

  async function saveResult() {
    if (sendingRef.current || sentRef.current) return;

    const resultNick = nick.trim();
    if (!resultNick) {
      setStatus('Wpisz pseudonim przed wysłaniem wyniku.');
      return;
    }

    sendingRef.current = true;
    setSending(true);

    const now = new Date();
    const date = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');

    const result: Result = {
      id: resultId.current,
      nick: resultNick,
      score: route.params.score,
      total: route.params.total,
      type: testName,
      date,
    };

    try {
      const existing = await getJSON<Result[]>(RESULTS_KEY);
      const results = existing ?? [];
      const updated = results.some((item) => item.id === resultId.current)
        ? results.map((item) => item.id === resultId.current ? result : item)
        : [result, ...results];
      await setJSON(RESULTS_KEY, updated);
    } catch (caught) {
      console.warn(caught);
      setStatus('Nie udało się zapisać wyniku na tym urządzeniu.');
      sendingRef.current = false;
      setSending(false);
      return;
    }

    setStatus('Zapisano na tym urządzeniu. Wysyłanie...');
    if (offlineMode || !online) {
      setStatus('Zapisano na tym urządzeniu. Wysyłanie wstrzymane bez sieci.');
      sentRef.current = false;
      setSent(false);
      sendingRef.current = false;
      setSending(false);
      return;
    }
    try {
      await sendResult({
        nick: result.nick,
        score: result.score,
        total: result.total,
        type: result.type,
      });
      sentRef.current = true;
      setSent(true);
      setStatus('Wysłano na serwer i zapisano na tym urządzeniu.');
    } catch (caught) {
      console.warn(caught);
      setStatus('Zapisano na tym urządzeniu. Nie udało się wysłać.');
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.score}>
        {route.params.score} / {route.params.total}
      </Text>
      <Text style={styles.testName}>{testName}</Text>

      <View style={styles.footer}>
        <TextInput
          value={nick}
          onChangeText={setNick}
          placeholder="Pseudonim"
          style={styles.input}
          editable={!sent}
        />
        <Text style={styles.status}>{status}</Text>
        <Pressable
          style={[styles.saveButton, (sending || sent || !nick.trim()) && styles.saveButtonDisabled]}
          disabled={sending || sent || !nick.trim()}
          onPress={() => void saveResult()}
        >
          <Text style={styles.saveText}>
            {sent ? 'Wysłano wynik' : sending ? 'Wysyłanie...' : 'Zapisz i wyślij wynik'}
          </Text>
        </Pressable>
        <Pressable
          style={styles.backButton}
          onPress={() => navigation.navigate('Home')}
        >
          <Text style={styles.backText}>Wróć do listy testów</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  score: {
    marginTop: 110,
    textAlign: 'center',
    color: '#1d4f83',
    fontFamily: FONTS.heading,
    fontSize: 42,
  },
  testName: {
    marginTop: 8,
    textAlign: 'center',
    color: '#666666',
    fontFamily: FONTS.text,
  },
  footer: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 30,
  },
  input: {
    height: 38,
    borderWidth: 1,
    borderColor: '#d0d9e4',
    borderRadius: 6,
    paddingHorizontal: 12,
    fontFamily: FONTS.text,
  },
  saveButton: {
    height: 44,
    marginTop: 8,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1d5d98',
  },
  saveText: {
    color: '#ffffff',
    fontFamily: FONTS.heading,
  },
  backButton: {
    marginTop: 18,
    alignItems: 'center',
  },
  backText: {
    color: '#1d5d98',
    fontFamily: FONTS.text,
  },
  status: {
    marginBottom: 8,
    color: '#777777',
    fontFamily: FONTS.text,
    fontSize: 11,
    textAlign: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.55,
  },
});
