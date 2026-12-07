import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { HomeNavigation } from '../navigation/types';
import { fetchTests } from '../api/remote';
import { useRemote } from '../api/useRemote';
import { FONTS } from '../theme';

export default function HomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const insets = useSafeAreaInsets();
  const remote = useRemote(fetchTests);

  if (remote.loading) {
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
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {remote.data?.map((test) => (
          <Pressable
            key={test.id}
            style={({ pressed }) => [
              styles.card,
              pressed && styles.cardPressed,
            ]}
            onPress={() =>
              navigation.navigate('Quiz', { testId: test.id, testName: test.name })
            }
          >
            <Text style={styles.cardTitle}>{test.name}</Text>
            <Text style={styles.cardDescription}>{test.description}</Text>
            <Text style={styles.cardCount}>
              {test.numberOfTasks} pytań
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        style={[styles.footer, { paddingBottom: 18 + insets.bottom }]}
        onPress={() => navigation.navigate('Results')}
      >
        <Text style={styles.footerText}>Wyniki</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
  },
  card: {
    width: '100%',
    minHeight: 92,
    marginBottom: 12,
    paddingHorizontal: 17,
    paddingVertical: 12,
    justifyContent: 'center',
    backgroundColor: '#f2f5f9',
    borderRadius: 8,
  },
  cardPressed: {
    backgroundColor: '#e7edf5',
  },
  cardTitle: {
    color: '#1d4f83',
    fontFamily: FONTS.heading,
    fontSize: 15,
  },
  cardDescription: {
    marginTop: 3,
    color: '#565656',
    fontFamily: FONTS.text,
    fontSize: 12,
  },
  cardCount: {
    marginTop: 4,
    color: '#7a7a7a',
    fontFamily: FONTS.text,
    fontSize: 11,
  },
  footer: {
    height: 68,
    backgroundColor: '#123b66',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 13,
  },
  footerText: {
    color: '#ffffff',
    fontFamily: FONTS.heading,
    fontSize: 12,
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
    paddingHorizontal: 16,
    height: 40,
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
