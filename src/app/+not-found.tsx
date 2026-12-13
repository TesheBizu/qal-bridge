import { Link, Stack } from 'expo-router';

import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <Screen title="Not found">
        <EmptyState
          icon="help-circle-outline"
          title="This page doesn't exist"
          message="Try searching for a word instead."
        />
        <Link href="/">
          <ThemedText color="primary" weight="semibold">
            Go to search
          </ThemedText>
        </Link>
      </Screen>
    </>
  );
}
