import { Router, Request, Response } from 'express';
import { Sticker, StickerPlacement } from '../models';
import { Types } from 'mongoose';

const router = Router();
const MOCK_FAMILY_ID = 'mock-family-1';
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// GET /api/sticker-placements
router.get('/', async (req: Request, res: Response) => {
  try {
    const { start, end } = req.query;

    const filter: Record<string, unknown> = {
      familyId: MOCK_FAMILY_ID
    };

    if (start || end) {
      const dateFilter: Record<string, string> = {};

      if (start) {
        if (typeof start !== 'string' || !DATE_REGEX.test(start)) {
          return res.status(400).json({ error: 'Invalid start date format. Expected YYYY-MM-DD' });
        }
        dateFilter.$gte = start;
      }

      if (end) {
        if (typeof end !== 'string' || !DATE_REGEX.test(end)) {
          return res.status(400).json({ error: 'Invalid end date format. Expected YYYY-MM-DD' });
        }
        dateFilter.$lte = end;
      }

      filter.date = dateFilter;
    }

    const placements = await StickerPlacement.find(filter).sort({ date: 1, createdAt: 1 });
    res.status(200).json(placements);
  } catch (error) {
    console.error('[StickerPlacements] Error fetching placements:', error);
    res.status(500).json({ error: 'Failed to fetch sticker placements' });
  }
});

// POST /api/sticker-placements
router.post('/', async (req: Request, res: Response) => {
  try {
    const { stickerId, date, name, emoji, x, y, size } = req.body;

    if (!stickerId || !Types.ObjectId.isValid(stickerId)) {
      return res.status(400).json({ error: 'Valid stickerId is required' });
    }

    if (!date || typeof date !== 'string' || !DATE_REGEX.test(date)) {
      return res.status(400).json({ error: 'Valid date is required (YYYY-MM-DD)' });
    }

    // Look up referenced sticker
    const sticker = await Sticker.findOne({
      _id: stickerId,
      familyId: MOCK_FAMILY_ID
    });

    if (!sticker) {
      return res.status(404).json({ error: 'Referenced sticker not found' });
    }

    // Default name and emoji from sticker if not specified
    const placementName = typeof name === 'string' && name.trim() ? name.trim() : sticker.name;
    const placementEmoji = typeof emoji === 'string' && emoji.trim() ? emoji.trim() : sticker.emoji;

    // Validate and clamp x and y to [0, 100]
    let posX = 50;
    if (typeof x === 'number' && !isNaN(x)) {
      posX = Math.max(0, Math.min(100, x));
    }

    let posY = 50;
    if (typeof y === 'number' && !isNaN(y)) {
      posY = Math.max(0, Math.min(100, y));
    }

    // Validate and clamp size to [28, 96], default 48
    let sizeVal = 48;
    if (typeof size === 'number' && !isNaN(size)) {
      sizeVal = Math.max(28, Math.min(96, Math.round(size)));
    }

    const placement = await StickerPlacement.create({
      familyId: MOCK_FAMILY_ID,
      stickerId: sticker._id,
      date,
      name: placementName,
      emoji: placementEmoji,
      x: posX,
      y: posY,
      size: sizeVal
    });

    res.status(201).json(placement);
  } catch (error) {
    console.error('[StickerPlacements] Error creating placement:', error);
    res.status(500).json({ error: 'Failed to place sticker' });
  }
});

// PATCH /api/sticker-placements/:id
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    if (!id || !Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid placement ID' });
    }

    const updates: Record<string, unknown> = {};

    // Validate date if provided
    if ('date' in req.body) {
      const { date } = req.body;
      if (typeof date !== 'string' || !DATE_REGEX.test(date)) {
        return res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD' });
      }
      updates.date = date;
    }

    // Validate and clamp x if provided
    if ('x' in req.body) {
      const { x } = req.body;
      if (typeof x !== 'number' || isNaN(x)) {
        return res.status(400).json({ error: 'x must be a number between 0 and 100' });
      }
      updates.x = Math.max(0, Math.min(100, x));
    }

    // Validate and clamp y if provided
    if ('y' in req.body) {
      const { y } = req.body;
      if (typeof y !== 'number' || isNaN(y)) {
        return res.status(400).json({ error: 'y must be a number between 0 and 100' });
      }
      updates.y = Math.max(0, Math.min(100, y));
    }

    // Validate name if provided
    if ('name' in req.body) {
      const { name } = req.body;
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'name must be a non-empty string' });
      }
      updates.name = name.trim();
    }

    // Validate and clamp size if provided (28 - 96)
    if ('size' in req.body) {
      const { size } = req.body;
      if (typeof size !== 'number' || isNaN(size)) {
        return res.status(400).json({ error: 'size must be a number between 28 and 96' });
      }
      updates.size = Math.max(28, Math.min(96, Math.round(size)));
    }

    const updatedPlacement = await StickerPlacement.findOneAndUpdate(
      { _id: id, familyId: MOCK_FAMILY_ID },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedPlacement) {
      return res.status(404).json({ error: 'Sticker placement not found' });
    }

    res.status(200).json(updatedPlacement);
  } catch (error) {
    console.error('[StickerPlacements] Error updating placement:', error);
    res.status(500).json({ error: 'Failed to update sticker placement' });
  }
});

// DELETE /api/sticker-placements/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    if (!id || !Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid placement ID' });
    }

    const deleted = await StickerPlacement.findOneAndDelete({
      _id: id,
      familyId: MOCK_FAMILY_ID
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Sticker placement not found' });
    }

    res.status(200).json({ message: 'Sticker placement removed successfully' });
  } catch (error) {
    console.error('[StickerPlacements] Error deleting placement:', error);
    res.status(500).json({ error: 'Failed to delete sticker placement' });
  }
});

export default router;
