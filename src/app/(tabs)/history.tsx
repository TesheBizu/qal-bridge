import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function HistoryScreen() {
  return (
    <Screen title="History" amharic="ታሪክ">
      <EmptyState
        letters={['ታ', 'ሪ', 'ክ']}
        title="No searches yet"
        message="Words you look up will be listed here, newest first."
        action={{ label: 'Find a word', href: '/' }}
      />
    </Screen>
  );
}
