import express from "express";

import Student from "../models/student.js";
import Product from "../models/product.js";
import Order from "../models/Order.js";
import authMiddleware from "../middleware/authmiddleware.js";

const router = express.Router();

// ADMIN DASHBOARD OVERVIEW
router.get("/", authMiddleware, async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admins can access the dashboard",
      });
    }

    // Get live statistics from MongoDB
    const [
      totalProducts,
      totalStudents,
      totalOrders,
      pendingOrders,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments(),
      Student.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ status: "Placed" }),
      Order.find()
        .populate("student", "name usn")
        .sort({ createdAt: -1 })
        .limit(5)
        .select("_id student totalAmount status createdAt"),
    ]);

    return res.status(200).json({
      success: true,
      statistics: {
        totalProducts,
        totalStudents,
        totalOrders,
        pendingOrders,
      },
      recentOrders,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load admin dashboard",
    });
  }
});

export default router;
