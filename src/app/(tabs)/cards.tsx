import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function CardsScreen() {
  return (
    <Screen title="Cards" subtitle="ካርዶች">
      <EmptyState
        icon="albums-outline"
        title="No flashcards yet"
        message="Flashcards are made from your favorite words."
      />
    </Screen>
  );
}
