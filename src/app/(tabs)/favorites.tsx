import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function FavoritesScreen() {
  return (
    <Screen title="Favorites" subtitle="ተወዳጆች">
      <EmptyState
        icon="star-outline"
        title="No favorites yet"
        message="Tap the star on any word to keep it here."
      />
    </Screen>
  );
}
