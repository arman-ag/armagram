import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../middleware/authenticate';
import { getLogger } from '../../common/logger';
import { prisma } from '../../config/prisma';
import { errors } from '../../common/errors';

const log = getLogger('users');

export const getMeHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const profile = await prisma.user.findUnique({ where: { id: user.id } });
  if (!profile) {
    throw errors.notFound('User not found');
  }
  return res.status(200).json({
    user: {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      role: profile.role,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt
    }
  });
});

const router = Router();

router.get('/me', authenticate, asyncHandler(getMeHandler));

export default router;
