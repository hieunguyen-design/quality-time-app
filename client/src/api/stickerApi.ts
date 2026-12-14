import { Sticker, StickerPlacement } from '@quality-time/shared';

const BASE_URL = '/api';

export async function fetchStickers(): Promise<Sticker[]> {
  const res = await fetch(`${BASE_URL}/stickers`);
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to load stickers');
  }
  return res.json();
}

export async function createSticker(emoji: string, name?: string): Promise<Sticker> {
  const res = await fetch(`${BASE_URL}/stickers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emoji, ...(name !== undefined ? { name } : {}) })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to create sticker');
  }
  return data;
}

export async function deleteSticker(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/stickers/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to delete sticker');
  }
}

export async function fetchStickerPlacements(
  start?: string,
  end?: string
): Promise<StickerPlacement[]> {
  const params = new URLSearchParams();
  if (start) params.set('start', start);
  if (end) params.set('end', end);

  const url = `${BASE_URL}/sticker-placements${params.toString() ? `?${params.toString()}` : ''}`;
  const res = await fetch(url);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to load sticker placements');
  }
  return res.json();
}

export async function createStickerPlacement(payload: {
  stickerId: string;
  date: string;
  name?: string;
  emoji?: string;
  x?: number;
  y?: number;
  size?: number;
}): Promise<StickerPlacement> {
  const res = await fetch(`${BASE_URL}/sticker-placements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to place sticker');
  }
  return data;
}

export async function updateStickerPlacement(
  id: string,
  updates: Partial<{ date: string; x: number; y: number; name: string; size: number }>
): Promise<StickerPlacement> {
  const res = await fetch(`${BASE_URL}/sticker-placements/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update sticker placement');
  }
  return data;
}

export async function deleteStickerPlacement(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/sticker-placements/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to remove sticker placement');
  }
}
