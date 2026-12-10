import mongoose from 'mongoose';

const cartSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  items: [{
    _id: false,
    slug: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1, max: 99 },
  }],
}, { timestamps: true });

const Cart = mongoose.models.Cart || mongoose.model('Cart', cartSchema, 'carts');

export default Cart;