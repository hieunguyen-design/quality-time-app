// eslint-disable-next-line @typescript-eslint/no-require-imports
const emojiData: Record<string, { name?: string }> = require('unicode-emoji-json');

/**
 * Resolves a human-readable title-cased name for an emoji.
 * Uses unicode-emoji-json for offline local lookup.
 * Truncates and trims to 24 characters max.
 * Falls back to "Sticker" if not found.
 */
export function resolveEmojiName(emoji: string): string {
  const trimmed = typeof emoji === 'string' ? emoji.trim() : '';
  if (!trimmed) {
    return 'Sticker';
  }

  const lookup = emojiData as Record<string, { name?: string } | undefined>;

  // Check direct emoji, without FE0F, or with FE0F
  const entry =
    lookup[trimmed] ||
    lookup[trimmed.replace(/\uFE0F/g, '')] ||
    lookup[trimmed + '\uFE0F'];

  const rawName = entry?.name;
  if (!rawName) {
    return 'Sticker';
  }

  // Convert to Title Case
  const titleCased = rawName.replace(/\b\w+/g, (word) =>
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  );

  const truncated = titleCased.trim().slice(0, 24).trim();
  return truncated || 'Sticker';
}
