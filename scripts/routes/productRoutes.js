import express from 'express';
import { requireAdmin } from '../middleware/adminAuth.js';
import {
  createProduct,
  getProducts,
  updateProduct,
  removeProduct,
} from '../controllers/productController.js';

const router = express.Router();

router.post('/products', requireAdmin, createProduct);
router.get('/products', getProducts);
router.put('/products/:id', requireAdmin, updateProduct);
router.delete('/products/:id', requireAdmin, removeProduct);

export default router;

