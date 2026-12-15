import type { DrawerContentComponentProps } from '@react-navigation/drawer';
import {
  DrawerContentScrollView,
  DrawerItem,
  DrawerItemList,
} from '@react-navigation/drawer';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, Switch, Text, View } from 'react-native';
import { useRemote } from '../api/useRemote';
import { getTests, type TestLoadResult } from '../db/repository';
import { pickOne, shuffle } from '../db/shuffle';
import { useOfflineMode } from '../api/offline';
import { FONTS } from '../theme';

export default function DrawerContent(props: DrawerContentComponentProps) {
  const remote = useRemote<TestLoadResult>((force) => getTests(force));
  const tests = useMemo(() => shuffle(remote.data?.tests ?? []), [remote.data]);
  const [offlineMode, setOfflineMode] = useOfflineMode();

  function openRandomTest() {
    const test = pickOne(tests);
    if (!test) return;
    props.navigation.navigate('Main', {
      screen: 'Quiz',
      params: { testId: test.id, testName: test.name },
    });
  }

  return (
    <DrawerContentScrollView {...props}>
      <DrawerItemList {...props} />
      <View style={{ paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: '#1d4f83', fontFamily: FONTS.heading, fontSize: 12 }}>
          Tryb offline
        </Text>
        <Switch
          value={offlineMode}
          onValueChange={setOfflineMode}
          trackColor={{ false: '#bfc7d0', true: '#e0ad43' }}
        />
      </View>
      <DrawerItem label="Losowy test" onPress={openRandomTest} />
      <Pressable
        onPress={() => void remote.reload(true)}
        style={{ marginHorizontal: 12, marginTop: 6, height: 40, borderRadius: 6, backgroundColor: '#edf2f7', alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={{ color: '#1d4f83', fontFamily: FONTS.heading, fontSize: 12 }}>
          Pobierz najnowsze testy
        </Text>
      </Pressable>
      {remote.loading && <ActivityIndicator style={{ marginTop: 16 }} />}
      {remote.error && (
        <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          <Text style={{ fontFamily: FONTS.text, color: '#777777' }}>
            {remote.error}
          </Text>
        </View>
      )}
      {tests.map((test) => (
        <DrawerItem
          key={test.id}
          label={test.name}
          onPress={() =>
            props.navigation.navigate('Main', {
              screen: 'Quiz',
              params: { testId: test.id, testName: test.name },
            })
          }
        />
      ))}
    </DrawerContentScrollView>
  );
}
