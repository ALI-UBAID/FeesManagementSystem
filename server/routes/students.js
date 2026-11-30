const express = require("express");
const Student = require("../models/Student");
const { verifyToken, requireRole } = require("../middleware/auth");

const router = express.Router();

const createStudent = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Request body is required" });
    }

    const { name, phone, guardianName } = req.body;
    const fields = [name, phone, guardianName];

    if (fields.some((value) => typeof value !== "string" || !value.trim())) {
      return res
        .status(400)
        .json({ message: "Name, phone and guardianName are required" });
    }
    const student = await Student.create({
      name: name.trim(),
      phone: phone.trim(),
      guardianName: guardianName.trim(),
    });

    return res
      .status(201)
      .json({ message: "Student Created Successfully", student });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "Student with this phone number already exists" });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

const getStudents = async (req, res) => {
  try {
    // pagination
    const page = Number(req.query.page ?? 1);
    const requestedLimit = Number(req.query.limit ?? 20);

    if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
      return res.status(400).json({ message: "Invalid limit" });
    }

    const limit = Math.min(requestedLimit, 100);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ message: "Invalid page number" });
    }

    const skip = (page - 1) * limit;
    const total = await Student.countDocuments();
    const totalPages = Math.ceil(total / limit);

    const students = await Student.find()
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit);

    return res.json({ page, students, total, totalPages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || typeof id !== "string" || !id.trim()) {
      return res.status(400).json({ message: "Invalid student ID" });
    }
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    return res
      .status(200)
      .json({ message: "Student fetched successfully", student });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid student ID" });
    }
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

router.get("/:id", verifyToken, requireRole("admin", "staff"), getStudentById);
router.post("/", verifyToken, requireRole("admin", "staff"), createStudent);
router.get("/", verifyToken, requireRole("admin", "staff"), getStudents);

module.exports = router;
