import express from 'express';
import process from 'node:process';
import {
  clearAdminSession,
  issueAdminSession,
  requireAdmin,
  verifyAdminCredentials,
} from '../middleware/adminAuth.js';

const router = express.Router();

router.post('/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) {
    return res.status(503).json({ message: 'Admin sign-in is not configured on this server.' });
  }

  if (!verifyAdminCredentials(email, password)) {
    return res.status(401).json({ message: 'Email or password is incorrect.' });
  }

  res.setHeader('Set-Cookie', issueAdminSession(email.trim().toLowerCase()));
  return res.json({ email: email.trim().toLowerCase() });
});

router.post('/auth/logout', (req, res) => {
  res.setHeader('Set-Cookie', clearAdminSession());
  return res.status(204).end();
});

router.get('/auth/me', requireAdmin, (req, res) => res.json(req.admin));

export default router;