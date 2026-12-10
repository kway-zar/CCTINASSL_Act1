import express from 'express';
import { requireAdmin } from '../middleware/adminAuth.js';
import {
  createTeamMember,
  getTeamMembers,
  removeTeamMember,
  updateTeamMember,
} from '../controllers/teamController.js';

const router = express.Router();

router.route('/team')
  .get(getTeamMembers)
  .post(requireAdmin, createTeamMember);
router.route('/team/:id')
  .put(requireAdmin, updateTeamMember)
  .delete(requireAdmin, removeTeamMember);

export default router;