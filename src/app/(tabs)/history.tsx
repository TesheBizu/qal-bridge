import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function HistoryScreen() {
  return (
    <Screen title="History" subtitle="ታሪክ">
      <EmptyState
        icon="time-outline"
        title="No searches yet"
        message="Words you look up will show up here."
      />
    </Screen>
  );
}
