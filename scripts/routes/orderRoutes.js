import express from 'express';
import { createOrder, getCustomerOrders, getOrders, updateOrderStatus } from '../controllers/orderController.js';
import { requireAdmin } from '../middleware/adminAuth.js';
import { requireCustomerSession } from '../middleware/customerSession.js';
import { getCart, updateCart } from '../controllers/cartController.js';

const router = express.Router();

router.get('/cart', requireCustomerSession, getCart);
router.patch('/cart', requireCustomerSession, updateCart);
router.post('/orders', requireCustomerSession, createOrder);
router.get('/orders/mine', requireCustomerSession, getCustomerOrders);
router.get('/orders', requireAdmin, getOrders);
router.patch('/orders/:id/status', requireAdmin, updateOrderStatus);

export default router;
