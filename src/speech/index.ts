import * as Speech from 'expo-speech';

type SpeakCallbacks = { onEnd: () => void; onError: () => void };

/**
 * Reads English text aloud with the device's own voice, which works offline
 * once the phone has an English voice installed.
 */
export function speakEnglish(text: string, { onEnd, onError }: SpeakCallbacks) {
  // Cuts off the previous word instead of queuing after it.
  void Speech.stop();
  Speech.speak(text, {
    language: 'en-US',
    // A little slower than normal speech, for learners.
    rate: 0.9,
    onDone: onEnd,
    onStopped: onEnd,
    onError,
  });
}
