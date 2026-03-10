const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");

const generateToken = (user) => {
  const payload = {
    id: user._id,
    email: user.email,
    role: user.role,
  };

  const secret = process.env.JWT_SECRET || "devsecret";
  const expiresIn = "7d";

  return jwt.sign(payload, secret, { expiresIn });
};

exports.register = async (req, res) => {
  try {
    const { name, email, password, role, classNumber, subject, classes } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "User already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashed,
      role: role || "student",
      classNumber,
      subject,
    });

    // Optionally create profile documents
    if (user.role === "student") {
      await Student.create({
        user: user._id,
        name: user.name,
        classNumber,
        attendance: 80,
        marks: { math: 75, science: 80, english: 70 },
      });
    } else if (user.role === "teacher") {
      const teacherClasses = Array.isArray(classes) ? classes : (typeof classes === "string" && classes ? classes.split(",").map((c) => c.trim()).filter(Boolean) : undefined);
      await Teacher.create({
        user: user._id,
        name: user.name,
        classNumber,
        classes: teacherClasses && teacherClasses.length ? teacherClasses : undefined,
        subject,
      });
    }

    const token = generateToken(user);

    return res.status(201).json({
      token,
      role: user.role,
      email: user.email,
      name: user.name,
      id: user._id,
      classNumber: user.classNumber || null,
    });
  } catch (err) {
    console.error("Registration Error:", err);
    return res.status(500).json({ message: "Server error during registration" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = generateToken(user);

    return res.json({
      token,
      role: user.role,
      email: user.email,
      name: user.name,
      id: user._id,
      classNumber: user.classNumber || null,
    });
  } catch (err) {
    console.error("Login Error:", err);
    return res.status(500).json({ message: "Server error during login" });
  }
};
