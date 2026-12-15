import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { fetchResults } from '../api/remote';
import { useRemote } from '../api/useRemote';
import { FONTS } from '../theme';
import { getJSON, RESULTS_KEY } from '../storage/storage';
import type { Result } from '../data/results';
import { mergeResults } from '../data/results';
import { useOfflineMode } from '../api/offline';

export default function ResultsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [offlineMode] = useOfflineMode();
  const remote = useRemote(async () => {
    const local = await getJSON<Result[]>(RESULTS_KEY) ?? [];
    if (offlineMode) return mergeResults(local, []);
    try {
      const server = await fetchResults();
      return mergeResults(local, server);
    } catch (caught) {
      if (local.length > 0) return local;
      throw caught;
    }
  });
  const results = remote.data ?? [];

  useFocusEffect(
    useCallback(() => {
      void remote.reload();
    }, [remote.reload])
  );

  async function refresh() {
    setRefreshing(true);
    try {
      await remote.reload();
    } finally {
      setRefreshing(false);
    }
  }

  if (remote.loading && !remote.data) {
    return (
      <View style={styles.state}>
        <ActivityIndicator size="large" color="#1d4f83" />
      </View>
    );
  }

  if (remote.error) {
    return (
      <View style={styles.state}>
        <Text style={styles.errorText}>{remote.error}</Text>
        <Pressable style={styles.retry} onPress={() => void remote.reload()}>
          <Text style={styles.retryText}>Spróbuj ponownie</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.sourceBar, offlineMode ? styles.offlineBar : styles.onlineBar]}>
        <Text style={styles.sourceText}>
          {offlineMode ? 'Tryb offline - wyniki z urządzenia' : 'Wyniki lokalne i z serwera'}
        </Text>
      </View>
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          results.length === 0 ? styles.emptyContent : styles.listContent
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { void refresh(); }} />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>Nie ma jeszcze żadnych wyników.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.resultDetails}>
              <Text style={styles.nick}>{item.nick || 'Nieznany użytkownik'}</Text>
              <Text style={styles.meta}>
                {item.type || 'Test'} · {item.date}
              </Text>
            </View>
            <Text style={styles.result}>
              {item.score}/{item.total}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  sourceBar: {
    minHeight: 36,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  offlineBar: {
    backgroundColor: '#f3c969',
  },
  onlineBar: {
    backgroundColor: '#edf2f7',
  },
  sourceText: {
    color: '#4d4d4d',
    fontFamily: FONTS.text,
    fontSize: 11,
  },
  listContent: {
    padding: 16,
  },
  emptyContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#777777',
    fontFamily: FONTS.text,
  },
  row: {
    minHeight: 64,
    marginBottom: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#edf2f7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultDetails: {
    flex: 1,
    paddingRight: 12,
  },
  nick: {
    color: '#1d4f83',
    fontFamily: FONTS.heading,
  },
  meta: {
    marginTop: 4,
    color: '#777777',
    fontFamily: FONTS.text,
    fontSize: 10,
  },
  result: {
    color: '#1d4f83',
    fontFamily: FONTS.heading,
    fontSize: 16,
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
  },
  errorText: {
    color: '#777777',
    fontFamily: FONTS.text,
    textAlign: 'center',
  },
  retry: {
    marginTop: 12,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 7,
    backgroundColor: '#1d5d98',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    color: '#ffffff',
    fontFamily: FONTS.heading,
  },
});
