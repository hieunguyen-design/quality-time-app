import { Router, Request, Response } from 'express';
import { Sticker, StickerPlacement } from '../models';
import { Types } from 'mongoose';
import { resolveEmojiName } from '../utils/emoji';

const router = Router();
const MOCK_FAMILY_ID = 'mock-family-1';

// GET /api/stickers
router.get('/', async (_req: Request, res: Response) => {
  try {
    const stickers = await Sticker.find({ familyId: MOCK_FAMILY_ID }).sort({ createdAt: -1 });
    res.status(200).json(stickers);
  } catch (error) {
    console.error('[Stickers] Error fetching stickers:', error);
    res.status(500).json({ error: 'Failed to fetch stickers' });
  }
});

// POST /api/stickers
router.post('/', async (req: Request, res: Response) => {
  try {
    const { emoji, name } = req.body;

    const trimmedEmoji = typeof emoji === 'string' ? emoji.trim() : '';

    if (!trimmedEmoji) {
      return res.status(400).json({ error: 'Emoji is required' });
    }

    let finalName = typeof name === 'string' ? name.trim() : '';

    // If no name provided, auto-assign from emoji
    if (!finalName) {
      finalName = resolveEmojiName(trimmedEmoji);
    }

    if (finalName.length < 1 || finalName.length > 24) {
      return res.status(400).json({ error: 'Sticker name must be between 1 and 24 characters' });
    }

    // Check for duplicate in the same family
    const existing = await Sticker.findOne({
      familyId: MOCK_FAMILY_ID,
      emoji: trimmedEmoji,
      name: finalName
    });

    if (existing) {
      return res.status(400).json({
        error: `A sticker with the emoji "${trimmedEmoji}" and name "${finalName}" already exists.`
      });
    }

    const sticker = await Sticker.create({
      familyId: MOCK_FAMILY_ID,
      emoji: trimmedEmoji,
      name: finalName
    });

    res.status(201).json(sticker);
  } catch (error) {
    console.error('[Stickers] Error creating sticker:', error);
    res.status(500).json({ error: 'Failed to create sticker' });
  }
});

// DELETE /api/stickers/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    if (!id || !Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid sticker ID' });
    }

    const deletedSticker = await Sticker.findOneAndDelete({
      _id: id,
      familyId: MOCK_FAMILY_ID
    });

    if (!deletedSticker) {
      return res.status(404).json({ error: 'Sticker not found' });
    }

    // Remove any existing placements of this sticker
    await StickerPlacement.deleteMany({
      stickerId: id,
      familyId: MOCK_FAMILY_ID
    });

    res.status(200).json({ message: 'Sticker and its placements deleted successfully' });
  } catch (error) {
    console.error('[Stickers] Error deleting sticker:', error);
    res.status(500).json({ error: 'Failed to delete sticker' });
  }
});

export default router;
