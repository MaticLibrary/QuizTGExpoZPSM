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

export default function ResultsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const remote = useRemote(fetchResults);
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

    if (remote.loading && !refreshing) {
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
  }

  return (
    <View style={styles.container}>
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
            <View>
              <Text style={styles.nick}>{item.nick}</Text>
              <Text style={styles.meta}>
                {item.type} · {item.date}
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
