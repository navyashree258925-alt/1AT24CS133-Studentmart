import express from "express";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/product.js";
import authMiddleware from "../middleware/authmiddleware.js";

const router = express.Router();

// STUDENT: PLACE ORDER
router.post("/", authMiddleware, async (req, res) => {
  const deductedItems = [];

  try {
    if (req.user?.role !== "student") {
      return res.status(403).json({
        message: "Only students can place orders",
      });
    }

    const { items, deliveryAddress } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Shopping cart is empty",
      });
    }

    const requiredFields = ["name", "phone", "address", "city", "pincode"];

    for (const field of requiredFields) {
      if (!deliveryAddress?.[field]?.toString().trim()) {
        return res.status(400).json({
          message: `Please enter ${field}`,
        });
      }
    }

    const orderItems = [];
    let totalAmount = 0;

    // Validate products and calculate total
    for (const item of items) {
      const productId = item.productId || item._id;
      const quantity = Number(item.quantity);

      if (!mongoose.isValidObjectId(productId)) {
        return res.status(400).json({
          message: "Invalid product ID",
        });
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          message: "Invalid product quantity",
        });
      }

      const product = await Product.findById(productId);

      if (!product) {
        return res.status(404).json({
          message: "Product not found",
        });
      }

      if (quantity > product.stock) {
        return res.status(400).json({
          message: `Only ${product.stock} units available for ${product.name}`,
        });
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity,
      });

      totalAmount += product.price * quantity;
    }

    // Deduct stock safely
    for (const item of orderItems) {
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: item.product,
          stock: { $gte: item.quantity },
        },
        {
          $inc: { stock: -item.quantity },
        },
        { new: true },
      );

      if (!updatedProduct) {
        throw new Error(
          `Insufficient stock for ${item.name}. Please refresh your cart.`,
        );
      }

      deductedItems.push(item);
    }

    // Save order in MongoDB
    const order = await Order.create({
      student: req.studentId,
      items: orderItems,
      deliveryAddress,
      totalAmount,
      status: "Placed",
    });

    return res.status(201).json({
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    console.error("Place order error:", error);

    // Restore deducted stock if order creation fails
    for (const item of deductedItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }

    return res.status(400).json({
      message: error.message || "Unable to place order",
    });
  }
});

// STUDENT: VIEW OWN ORDERS
router.get("/my-orders", authMiddleware, async (req, res) => {
  try {
    if (req.user?.role !== "student") {
      return res.status(403).json({
        message: "Only students can view their orders",
      });
    }

    const orders = await Order.find({
      student: req.studentId,
    }).sort({ createdAt: -1 });

    return res.status(200).json(orders);
  } catch (error) {
    console.error("My orders error:", error);

    return res.status(500).json({
      message: "Unable to fetch orders",
    });
  }
});

// ADMIN: VIEW ALL ORDERS
router.get("/", authMiddleware, async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      return res.status(403).json({
        message: "Only admins can view all orders",
      });
    }

    const orders = await Order.find()
      .populate("student", "name usn email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Fetch orders error:", error);

    return res.status(500).json({
      message: "Unable to fetch orders",
    });
  }
});

// ADMIN: UPDATE ORDER STATUS
router.patch("/:id/status", authMiddleware, async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      return res.status(403).json({
        message: "Only admins can update order status",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const allowedStatuses = ["Placed", "Packed", "Delivered"];

    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    return res.status(200).json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Update order status error:", error);

    return res.status(500).json({
      message: "Unable to update order status",
    });
  }
});

export default router;
