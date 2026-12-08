import { Platform } from 'react-native';

export const API_BASE_URL = Platform.OS === 'web'
  ? 'http://localhost:3001/quiz'
  : 'https://tgryl.pl/quiz';
export const TESTS_URL = `${API_BASE_URL}/tests`;
export const RESULTS_URL = `${API_BASE_URL}/results?last=20`;
export const testUrl = (id: string) => `${API_BASE_URL}/test/${encodeURIComponent(id)}`;
export const resultUrl = `${API_BASE_URL}/result`;
