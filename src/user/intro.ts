import { createStore } from './store';

/** Whether the intro was shown. It opens once, on the first start. */
export const intro = createStore<'new' | 'seen'>('intro', 'new', (saved) =>
  saved === 'seen' ? 'seen' : 'new',
);
