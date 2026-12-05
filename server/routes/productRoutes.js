import express from "express";
import mongoose from "mongoose";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import Product from "../models/product.js";
import authMiddleware from "../middleware/authmiddleware.js";

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDirectory = path.join(__dirname, "../uploads");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Only Admin users can perform this action.",
    });
  }

  next();
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName =
      Date.now() + "-" + Math.round(Math.random() * 1e9) + extension;

    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG, WEBP and GIF images are allowed."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

// GET ALL PRODUCTS
router.get("/", async (req, res) => {
  try {
    const { search, category, sort } = req.query;
    const filter = {};

    if (search && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      const searchRegex = new RegExp(safeSearch, "i");

      filter.$or = [{ name: searchRegex }, { description: searchRegex }];
    }

    if (category && category !== "All") {
      const safeCategory = escapeRegex(category.trim());

      filter.category = {
        $regex: `^${safeCategory}$`,
        $options: "i",
      };
    }

    let query = Product.find(filter);

    if (sort === "low") {
      query = query.sort({ price: 1 });
    } else if (sort === "high") {
      query = query.sort({ price: -1 });
    } else {
      query = query.sort({ createdAt: -1 });
    }

    const products = await query;

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch products",
    });
  }
});

// GET SINGLE PRODUCT
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Get product error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch product details",
    });
  }
});

// ADD ONE PRODUCT TO CART AND REDUCE DATABASE STOCK
router.post("/:id/add-to-cart", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: id,
        stock: { $gt: 0 },
      },
      {
        $inc: { stock: -1 },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!product) {
      const existingProduct = await Product.findById(id);

      if (!existingProduct) {
        return res.status(404).json({
          success: false,
          message: "Product not found.",
        });
      }

      return res.status(409).json({
        success: false,
        message: "This product is out of stock.",
        stock: existingProduct.stock,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product added to cart successfully!",
      product,
    });
  } catch (error) {
    console.error("Add to cart stock update error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add product to cart.",
    });
  }
});

// INCREASE EXISTING PRODUCT STOCK - ADMIN ONLY
router.post("/:id/restock", authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const quantity = Number(req.body.quantity);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid positive whole number.",
      });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      {
        $inc: { stock: quantity },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `${quantity} units added successfully.`,
      product,
    });
  } catch (error) {
    console.error("Restock product error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to increase product stock.",
    });
  }
});

// ADD PRODUCT - ADMIN ONLY
router.post(
  "/",
  authMiddleware,
  adminOnly,
  upload.single("image"),
  async (req, res) => {
    try {
      const {
        name,
        price,
        category,
        stock,
        description,
        imageUrl: submittedImageUrl,
      } = req.body;

      if (
        !name?.trim() ||
        price === undefined ||
        !category?.trim() ||
        stock === undefined ||
        !description?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please fill all required product fields.",
        });
      }

      const numericPrice = Number(price);
      const numericStock = Number(stock);

      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid product price.",
        });
      }

      if (!Number.isInteger(numericStock) || numericStock < 0) {
        return res.status(400).json({
          success: false,
          message: "Stock must be a non-negative whole number.",
        });
      }

      let imageUrl = "";

      if (req.file) {
        imageUrl = `/uploads/${req.file.filename}`;
      } else if (submittedImageUrl?.trim()) {
        try {
          const parsedUrl = new URL(submittedImageUrl.trim());

          if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            return res.status(400).json({
              success: false,
              message: "Please enter a valid HTTP or HTTPS image URL.",
            });
          }

          imageUrl = parsedUrl.href;
        } catch {
          return res.status(400).json({
            success: false,
            message: "Please enter a valid image URL.",
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: "Please provide an image URL or select an image file.",
        });
      }

      const product = await Product.create({
        name: name.trim(),
        price: numericPrice,
        category: category.trim(),
        stock: numericStock,
        imageUrl,
        description: description.trim(),
      });

      res.status(201).json({
        success: true,
        message: "Product added successfully!",
        product,
      });
    } catch (error) {
      console.error("Add product error:", error);

      if (req.file) {
        fs.unlink(path.join(uploadDirectory, req.file.filename), () => {});
      }

      res.status(500).json({
        success: false,
        message: error.message || "Unable to add product.",
      });
    }
  },
);

// DELETE PRODUCT - ADMIN ONLY
router.delete("/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.imageUrl?.startsWith("/uploads/")) {
      const imageName = path.basename(product.imageUrl);
      const imagePath = path.join(uploadDirectory, imageName);

      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await Product.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Product deleted successfully!",
    });
  } catch (error) {
    console.error("Delete product error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete product.",
    });
  }
});

export default router;
