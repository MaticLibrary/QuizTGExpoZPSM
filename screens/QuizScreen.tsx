import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRemote } from '../api/useRemote';
import { getTasks, type TaskLoadResult } from '../db/repository';
import { shuffle } from '../db/shuffle';
import { FONTS } from '../theme';
import type { HomeStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<HomeStackParamList, 'Quiz'>;

export default function QuizScreen({ route }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<HomeStackParamList, 'Quiz'>>();
  const loadTasks = useCallback(
    (force?: boolean) => getTasks(route.params.testId, force),
    [route.params.testId]
  );
  const remote = useRemote<TaskLoadResult>(loadTasks);
  const tasks = useMemo(
    () => shuffle(remote.data?.tasks ?? []).map((task) => ({
      ...task,
      answers: shuffle(task.answers),
    })),
    [remote.data],
  );
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [remaining, setRemaining] = useState(-1);
  const advancing = useRef(false);
  const task = tasks[index];

  function advance(correct: boolean) {
    if (advancing.current) return;
    advancing.current = true;

    const gained = correct ? 1 : 0;
    const nextScore = score + gained;

    if (index >= tasks.length - 1) {
      navigation.replace('Score', {
        testId: route.params.testId,
        testName: route.params.testName ?? 'Test',
        score: nextScore,
        total: tasks.length,
      });
      return;
    }

    setScore(nextScore);
    const nextIndex = index + 1;
    setIndex(nextIndex);
    setRemaining(tasks[nextIndex]?.duration ?? 0);
    advancing.current = false;
  }

  useEffect(() => {
    if (!task) return;
    setRemaining(task.duration);
  }, [task]);

  useEffect(() => {
    if (!task) return;
    const timer = setInterval(() => {
      setRemaining((left) => (left <= 1 ? 0 : left - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [index, task]);

  useEffect(() => {
    if (remaining === 0 && task) {
      advance(false);
    }
  }, [remaining, task]);

  if (remote.loading && !remote.data) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#1d4f83" />
      </View>
    );
  }

  if (remote.error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{remote.error}</Text>
        <Pressable style={styles.retry} onPress={() => void remote.reload()}>
          <Text style={styles.retryText}>Spróbuj ponownie</Text>
        </Pressable>
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Brak pytań</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.sourceText}>
        {remote.data?.source === 'cache'
          ? 'Pytania z pamięci urządzenia'
          : 'Pytania pobrane ze serwera'}
      </Text>
      <View style={styles.headerRow}>
        <Text style={styles.testName}>{route.params.testName ?? 'Test'} · {index + 1}/{tasks.length}</Text>
        <Text style={styles.timer}>{remaining}s</Text>
      </View>

      <Text style={styles.question}>{task.question}</Text>

      <View style={styles.answers}>
        {task.answers.map((answer) => (
          <Pressable
            key={answer.content}
            style={styles.answer}
            onPress={() => advance(answer.isCorrect)}
          >
            <Text style={styles.answerText}>{answer.content}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  testName: {
    color: '#777777',
    fontFamily: FONTS.text,
    fontSize: 11,
  },
  timer: {
    color: '#777777',
    fontFamily: FONTS.heading,
    fontSize: 11,
  },
  question: {
    marginTop: 18,
    color: '#1d4f83',
    fontFamily: FONTS.heading,
    fontSize: 16,
  },
  answers: {
    marginTop: 12,
  },
  answer: {
    height: 38,
    marginBottom: 8,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#d0d9e4',
    borderRadius: 7,
  },
  answerText: {
    color: '#1d4f83',
    fontFamily: FONTS.text,
    fontSize: 12,
  },
  sourceText: {
    marginBottom: 8,
    color: '#777777',
    fontFamily: FONTS.text,
    fontSize: 10,
  },
  title: {
    color: '#1d4f83',
    fontFamily: FONTS.heading,
    fontSize: 22,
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
