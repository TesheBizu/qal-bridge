import { WordItemRow } from '@/components/entry-row';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';
import { useWordItems } from '@/dictionary';
import { favorites, useStored } from '@/user';

export default function FavoritesScreen() {
  const saved = useStored(favorites);
  const items = useWordItems(saved);

  if (saved.length === 0) {
    return (
      <Screen title="Favorites" amharic="ተወዳጆች">
        <EmptyState
          letters={['ፍ', 'ቅ', 'ር']}
          title="No favorites yet"
          message="Tap the heart next to a word to keep it here, on this device."
          action={{ label: 'Find a word', href: '/' }}
        />
      </Screen>
    );
  }
  return (
    <Screen
      title="Favorites"
      amharic="ተወዳጆች"
      list={{
        items: items ?? [],
        keyOf: (item) => `${item.language}:${item.entry.key}`,
        renderItem: (item, index) => <WordItemRow item={item} divided={index > 0} />,
      }}
    />
  );
}
