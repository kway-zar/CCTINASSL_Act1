import Product from '../models/products.js';
import Cart from '../models/carts.js';

function cartResponse(cart) {
  return cart?.items ?? [];
}

export async function getCart(req, res, next) {
  try {
    const cart = await Cart.findOne({ sessionId: req.customerSessionId }).lean();
    return res.json({ items: cartResponse(cart) });
  } catch (error) {
    return next(error);
  }
}

export async function updateCart(req, res, next) {
  const { action, slug, size, quantity } = req.body ?? {};
  if (!['add', 'set', 'remove', 'clear'].includes(action)) {
    return res.status(400).json({ message: 'Choose a valid cart action.' });
  }
  if (action === 'clear') {
    try {
      await Cart.deleteOne({ sessionId: req.customerSessionId });
      return res.json({ items: [] });
    } catch (error) {
      return next(error);
    }
  }
  if (
    typeof slug !== 'string' || !slug.trim() || slug.length > 100 ||
    typeof size !== 'string' || !size.trim() || size.length > 50 ||
    !Number.isInteger(quantity) || quantity < 0 || quantity > 99 ||
    (action === 'add' && quantity < 1)
  ) {
    return res.status(400).json({ message: 'Provide a valid product, size, and quantity.' });
  }

  try {
    const product = await Product.findOne({ slug: slug.trim() });
    if (!product || !product.sizes.some((availableSize) => availableSize.label === size.trim())) {
      return res.status(400).json({ message: 'The selected product or size is no longer available.' });
    }

    const cart = await Cart.findOne({ sessionId: req.customerSessionId })
      ?? new Cart({ sessionId: req.customerSessionId, items: [] });
    const itemIndex = cart.items.findIndex((item) => item.slug === slug.trim() && item.size === size.trim());

    if (action === 'remove' || (action === 'set' && quantity === 0)) {
      if (itemIndex >= 0) cart.items.splice(itemIndex, 1);
    } else if (itemIndex >= 0) {
      const nextQuantity = action === 'add' ? cart.items[itemIndex].quantity + quantity : quantity;
      if (nextQuantity > 99) {
        return res.status(400).json({ message: 'Cart item quantities cannot exceed 99.' });
      }
      cart.items[itemIndex].quantity = nextQuantity;
    } else {
      if (cart.items.length >= 50) {
        return res.status(400).json({ message: 'Your cart cannot contain more than 50 different items.' });
      }
      cart.items.push({ slug: slug.trim(), size: size.trim(), quantity });
    }

    await cart.save();
    return res.json({ items: cartResponse(cart) });
  } catch (error) {
    return next(error);
  }
}