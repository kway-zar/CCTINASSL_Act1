import Product from '../models/products.js';
import Order from '../models/orders.js';
import Cart from '../models/carts.js';

const isNonEmptyString = (value, maxLength) => (
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength
);

export async function createOrder(req, res) {
  const { customer, fulfillment, address = '' } = req.body ?? {};

  if (
    !customer ||
    typeof customer !== 'object' ||
    Array.isArray(customer) ||
    !isNonEmptyString(customer.name, 120) ||
    !isNonEmptyString(customer.email, 254) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim()) ||
    !isNonEmptyString(customer.phone, 25) ||
    customer.phone.trim().length < 7 ||
    !['pickup', 'delivery'].includes(fulfillment) ||
    (fulfillment === 'delivery' && !isNonEmptyString(address, 500)) ||
    (address !== '' && !isNonEmptyString(address, 500))
  ) {
    return res.status(400).json({ message: 'Please provide valid customer, fulfillment, and order details.' });
  }

  try {
    const cart = await Cart.findOne({ sessionId: req.customerSessionId }).lean();
    const items = cart?.items ?? [];
    if (items.length === 0 || items.length > 50) {
      return res.status(400).json({ message: 'Your cart is empty or contains too many items.' });
    }

    const products = await Product.find({
      slug: { $in: [...new Set(items.map((item) => item.slug.trim()))] },
    });
    const productsBySlug = new Map(products.map((product) => [product.slug, product]));
    const orderItems = [];

    for (const item of items) {
      const product = productsBySlug.get(item.slug.trim());
      const size = product?.sizes.find((availableSize) => availableSize.label === item.size.trim());

      if (!product || !size) {
        return res.status(400).json({ message: 'One or more selected products or sizes are no longer available.' });
      }

      orderItems.push({
        product: product._id,
        slug: product.slug,
        name: product.name,
        size: size.label,
        price: size.price,
        quantity: item.quantity,
      });
    }

    const order = await Order.create({
      sessionId: req.customerSessionId,
      customer: {
        name: customer.name.trim(),
        email: customer.email.trim(),
        phone: customer.phone.trim(),
      },
      fulfillment,
      address: fulfillment === 'delivery' ? address.trim() : '',
      items: orderItems,
      total: orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    });

    await Cart.deleteOne({ sessionId: req.customerSessionId });
    return res.status(201).json(order);
  } catch (error) {
    console.error('Failed to create order:', error.message);
    return res.status(500).json({ message: 'Unable to save the order. Please try again.' });
  }
}

export async function getCustomerOrders(req, res, next) {
  try {
    const orders = await Order.find({ sessionId: req.customerSessionId }).sort({ createdAt: -1 });
    return res.json(orders);
  } catch (error) {
    return next(error);
  }
}

export async function getOrders(req, res, next) {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    return res.json(orders);
  } catch (error) {
    return next(error);
  }
}

export async function updateOrderStatus(req, res, next) {
  const allowedStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
  if (!allowedStatuses.includes(req.body?.status)) {
    return res.status(400).json({ message: 'Choose a valid order status.' });
  }

  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true },
    );
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    return res.json(order);
  } catch (error) {
    return next(error);
  }
}
