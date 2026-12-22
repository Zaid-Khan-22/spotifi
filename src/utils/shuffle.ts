/**
 * True Fisher-Yates shuffle returning a new array without mutating the input.
 */
export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Builds a shuffle order with `pinnedId` kept at index 0 so playback never interrupts
 * when toggling shuffle ON mid-song.
 */
export function createShuffleOrder(queue: readonly string[], pinnedId: string | null): string[] {
  if (queue.length === 0) return [];
  if (!pinnedId || !queue.includes(pinnedId)) {
    return fisherYatesShuffle(queue);
  }
  const rest = queue.filter((id) => id !== pinnedId);
  return [pinnedId, ...fisherYatesShuffle(rest)];
}

/**
 * Creates a fresh reshuffled order after a full cycle finishes in Repeat All mode,
 * avoiding immediately repeating the just-finished track when queue length > 1.
 */
export function createNextCycleShuffle(queue: readonly string[], lastTrackId: string | null): string[] {
  if (queue.length <= 1) return queue.slice();
  const shuffled = fisherYatesShuffle(queue);
  if (lastTrackId && shuffled[0] === lastTrackId) {
    const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
    [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
  }
  return shuffled;
}
