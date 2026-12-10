import express from 'express';
import { requireAdmin } from '../middleware/adminAuth.js';
import {
  createBlogArticle,
  getBlogArticles,
  removeBlogArticle,
  updateBlogArticle,
} from '../controllers/blogController.js';

const router = express.Router();

router.route('/blogs')
  .get(getBlogArticles)
  .post(requireAdmin, createBlogArticle);
router.route('/blogs/:id')
  .put(requireAdmin, updateBlogArticle)
  .delete(requireAdmin, removeBlogArticle);

export default router;