import { Stack } from 'expo-router';

import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <Screen title="Not found" amharic="አልተገኘም">
        <EmptyState
          letters={['የ', 'ለ', 'ም']}
          title="This page doesn’t exist"
          message="Look up a word instead."
          action={{ label: 'Go to search', href: '/' }}
        />
      </Screen>
    </>
  );
}
