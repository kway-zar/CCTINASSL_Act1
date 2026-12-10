import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  sessionId: { type: String, index: true, select: false },
  customer: {
    _id: false,
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, required: true, trim: true, maxlength: 25 },
  },
  fulfillment: { type: String, required: true, enum: ['pickup', 'delivery'] },
  address: { type: String, trim: true, maxlength: 500, default: '' },
  items: [{
    _id: false,
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    slug: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  }],
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], default: 'pending' },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, order) {
      delete order.sessionId;
      return order;
    },
  },
});

const Order = mongoose.models.Order || mongoose.model('Order', orderSchema, 'orders');

export default Order;
