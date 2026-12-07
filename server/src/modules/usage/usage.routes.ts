import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../middleware/authenticate';
import { getTokenUsageSince } from './usage.service';
import { errors } from '../../common/errors';

const router = Router();

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const [daily, monthly] = await Promise.all([
    getTokenUsageSince(user.id, startOfDay),
    getTokenUsageSince(user.id, startOfMonth)
  ]);
  return res.status(200).json({ usage: { daily, monthly } });
}));

export default router;
