import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Result } from '../data/results';
import type { HomeStackParamList } from '../navigation/types';
import { getJSON, RESULTS_KEY, setJSON } from '../storage/storage';
import { sendResult } from '../api/remote';
import { FONTS } from '../theme';

type Props = NativeStackScreenProps<HomeStackParamList, 'Score'>;

export default function ScoreScreen({ route, navigation }: Props) {
  const [nick, setNick] = useState('');
  const saved = useRef(false);
  const sending = useRef(false);
  const sent = useRef(false);
  const resultId = useRef(`${Date.now()}-${route.params.testId}`);
  const testName = route.params.testName;
  const [status, setStatus] = useState('Zapisuję wynik na tym urządzeniu...');

  async function saveResult(send: boolean) {
    if (sending.current) return;
    if (send) sending.current = true;

    const now = new Date();
    const date = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');

    const result: Result = {
      id: resultId.current,
      nick: nick.trim() || 'Pseudonim',
      score: route.params.score,
      total: route.params.total,
      type: testName,
      date,
    };

    const existing = await getJSON<Result[]>(RESULTS_KEY);
    const results = existing ?? [];
    const updated = results.some((item) => item.id === resultId.current)
      ? results.map((item) => item.id === resultId.current ? result : item)
      : [result, ...results];
    await setJSON(RESULTS_KEY, updated);
    saved.current = true;

    if (!send) {
      setStatus(saved.current ? 'Zapisano na tym urządzeniu.' : 'Zapisano na tym urządzeniu.');
      return;
    }

    setStatus('Zapisano na tym urządzeniu. Wysyłanie...');
    try {
      await sendResult({
        nick: result.nick,
        score: result.score,
        total: result.total,
        type: result.type,
      });
      sent.current = true;
      setStatus('Wysłano na serwer i zapisano na tym urządzeniu.');
    } catch (caught) {
      console.warn(caught);
      setStatus('Zapisano na tym urządzeniu. Nie udało się wysłać.');
    } finally {
      sending.current = false;
    }
  }

  useEffect(() => {
    if (!saved.current) {
      void saveResult(true);
    }
  }, []);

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
        />
        <Text style={styles.status}>{status}</Text>
        <Pressable
          style={[styles.saveButton, sending.current && styles.saveButtonDisabled]}
          disabled={sending.current}
          onPress={() => void saveResult(!sent.current)}
        >
          <Text style={styles.saveText}>
            {sent.current ? 'Zapisz zmieniony pseudonim' : 'Zapisz wynik'}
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
