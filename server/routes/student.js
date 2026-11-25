import express from "express";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import Student from "../models/student.js";
import authMiddleware from "../middleware/authmiddleware.js";

const router = express.Router();

// ADMIN ONLY MIDDLEWARE
function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      message: "Only admins can perform this action",
    });
  }

  next();
}

// ADMIN: GET ALL STUDENTS
router.get("/admin/all", authMiddleware, adminOnly, async (req, res) => {
  try {
    const students = await Student.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    console.error("Get all students error:", error);

    res.status(500).json({
      message: "Unable to fetch students",
    });
  }
});

// ADMIN: BLOCK OR UNBLOCK STUDENT
router.patch(
  "/admin/:id/status",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { isActive } = req.body;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          message: "Invalid student ID",
        });
      }

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          message: "Please provide a valid account status",
        });
      }

      const student = await Student.findByIdAndUpdate(
        id,
        { isActive },
        {
          new: true,
          runValidators: true,
        },
      ).select("-password");

      if (!student) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      res.status(200).json({
        success: true,
        message: isActive
          ? "Student account unblocked successfully"
          : "Student account blocked successfully",
        student,
      });
    } catch (error) {
      console.error("Update student status error:", error);

      res.status(500).json({
        message: "Unable to update student status",
      });
    }
  },
);

// ADMIN: DELETE STUDENT
router.delete("/admin/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid student ID",
      });
    }

    const student = await Student.findByIdAndDelete(id);

    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Student account deleted successfully",
    });
  } catch (error) {
    console.error("Delete student error:", error);

    res.status(500).json({
      message: "Unable to delete student",
    });
  }
});

// GET STUDENT PROFILE
router.get("/me", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Students only",
      });
    }

    const student = await Student.findById(req.studentId).select("-password");

    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.status(200).json({ student });
  } catch (error) {
    console.error("Get profile error:", error);

    res.status(500).json({
      message: "Unable to get student profile",
    });
  }
});

// UPDATE STUDENT PROFILE
router.put("/me", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Students only",
      });
    }

    const { name, email, phone, college, course, year } = req.body;

    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({
        message: "Name and email are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingEmail = await Student.findOne({
      email: normalizedEmail,
      _id: { $ne: req.studentId },
    });

    if (existingEmail) {
      return res.status(409).json({
        message: "Email is already in use",
      });
    }

    const student = await Student.findByIdAndUpdate(
      req.studentId,
      {
        name: name.trim(),
        email: normalizedEmail,
        phone: phone || "",
        college: college || "",
        course: course || "",
        year: year || "2nd Year",
      },
      {
        new: true,
        runValidators: true,
      },
    ).select("-password");

    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.status(200).json({
      message: "Profile updated successfully",
      student,
    });
  } catch (error) {
    console.error("Profile update error:", error);

    res.status(500).json({
      message: "Unable to update profile",
    });
  }
});

// CHANGE PASSWORD
router.put("/change-password", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Students only",
      });
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Enter both current and new passwords",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "New password must contain at least 6 characters",
      });
    }

    const student = await Student.findById(req.studentId);

    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, student.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    student.password = await bcrypt.hash(newPassword, 10);
    await student.save();

    res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Password change error:", error);

    res.status(500).json({
      message: "Unable to change password",
    });
  }
});

export default router;
