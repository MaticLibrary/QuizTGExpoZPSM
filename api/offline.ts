import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const OFFLINE_MODE_KEY = 'quiz.offlineMode';

let forcedOffline = false;
const listeners = new Set<(value: boolean) => void>();

export async function initializeOfflineMode(): Promise<void> {
  const raw = await AsyncStorage.getItem(OFFLINE_MODE_KEY);
  setForcedOffline(raw === 'true');
}

export function isOfflineForced(): boolean {
  return forcedOffline;
}

export function setForcedOffline(value: boolean): void {
  forcedOffline = value;
  void AsyncStorage.setItem(OFFLINE_MODE_KEY, value ? 'true' : 'false');
  listeners.forEach((listener) => listener(value));
}

export function useOfflineMode(): [boolean, (value: boolean) => void] {
  const [value, setValue] = useState(forcedOffline);

  useEffect(() => {
    const listener = (next: boolean) => setValue(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return [value, setForcedOffline];
}
