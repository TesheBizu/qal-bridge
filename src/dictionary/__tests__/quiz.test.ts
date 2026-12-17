import { makeQuestion, toQuizWord, type Level, type QuizWord } from '../quiz';

const word = (en: string, am: string, level: Level = 'easy', also: string[] = []): QuizWord => ({
  ref: { language: 'en', key: `${en}|noun` },
  partOfSpeech: 'noun',
  level,
  text: { en, am },
  accepted: new Set([en, am, ...also]),
});

const house = word('house', 'ቤት', 'easy', ['home']);
const pool = [
  house,
  word('home', 'ቤት'),
  word('dog', 'ውሻ'),
  word('cat', 'ድመት'),
  word('sun', 'ፀሐይ'),
  word('moon', 'ጨረቃ'),
  word('chisel', 'መሮ', 'hard'),
];

describe('makeQuestion', () => {
  it('offers four different answers, one of them right', () => {
    for (let i = 0; i < 30; i++) {
      const { choices } = makeQuestion(house, 'en', pool);
      expect(choices).toHaveLength(4);
      expect(choices.filter((choice) => choice.text.am === 'ቤት')).toEqual([house]);
      expect(choices.map((choice) => choice.level)).not.toContain('hard');
    }
  });

  it('puts the right answer in different places', () => {
    const places = new Set(
      Array.from({ length: 60 }, () => makeQuestion(house, 'en', pool).choices.indexOf(house)),
    );
    expect(places.size).toBe(4);
  });

  it('offers answers that look alike on the hard level', () => {
    const hard = ['chisel', 'chapel', 'cheese', 'church', 'ox', 'bulldozer'].map((en, i) =>
      word(en, `ቃ${i}`, 'hard'),
    );
    const { choices } = makeQuestion(hard[0], 'am', hard);
    expect(choices.map((choice) => choice.text.en).sort()).toEqual([
      'chapel',
      'cheese',
      'chisel',
      'church',
    ]);
  });
});

describe('toQuizWord', () => {
  it('takes the first meaning of a saved Amharic word and accepts the others', () => {
    const entry = {
      id: 1,
      key: 'ሠራ|verb',
      amharic: 'ሠራ',
      transliteration: 'sera',
      english: 'to work, to make (something)',
      partOfSpeech: 'verb',
    };
    const result = toQuizWord({ language: 'am', entry });
    expect(result?.text).toEqual({ en: 'work', am: 'ሠራ' });
    expect(result?.accepted.has('make')).toBe(true);
  });

  it('skips a word without a translation', () => {
    const entry = { id: 1, key: 'a|noun', word: 'a', partOfSpeech: 'noun', ipa: '', amharic: '' };
    expect(toQuizWord({ language: 'en', entry })).toBeNull();
  });
});
