import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function CardsScreen() {
  return (
    <Screen title="Cards" amharic="ካርዶች">
      <EmptyState
        letters={['ካ', 'ር', 'ድ']}
        title="No flashcards yet"
        message="Practice cards will be made from your favorite words."
        action={{ label: 'Find a word', href: '/' }}
      />
    </Screen>
  );
}
