import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function FavoritesScreen() {
  return (
    <Screen title="Favorites" amharic="ተወዳጆች">
      <EmptyState
        letters={['ፍ', 'ቅ', 'ር']}
        title="No favorites yet"
        message="Words you save will be kept here, on this device."
        action={{ label: 'Find a word', href: '/' }}
      />
    </Screen>
  );
}
