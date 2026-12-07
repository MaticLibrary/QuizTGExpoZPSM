import type { DrawerContentComponentProps } from '@react-navigation/drawer';
import {
  DrawerContentScrollView,
  DrawerItem,
  DrawerItemList,
} from '@react-navigation/drawer';
import { ActivityIndicator, Text, View } from 'react-native';
import { fetchTests } from '../api/remote';
import { useRemote } from '../api/useRemote';
import { FONTS } from '../theme';

export default function DrawerContent(props: DrawerContentComponentProps) {
  const remote = useRemote(fetchTests);

  return (
    <DrawerContentScrollView {...props}>
      <DrawerItemList {...props} />
      {remote.loading && <ActivityIndicator style={{ marginTop: 16 }} />}
      {remote.error && (
        <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          <Text style={{ fontFamily: FONTS.text, color: '#777777' }}>
            {remote.error}
          </Text>
        </View>
      )}
      {remote.data?.map((test) => (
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
