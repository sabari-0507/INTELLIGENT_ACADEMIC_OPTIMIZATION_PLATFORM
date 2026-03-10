const express = require("express");
const router = express.Router();
const teacherController = require("../controllers/teacherController");
const authMiddleware = require("../middleware/authMiddleware");

const multer = require("multer");
const upload = multer({ dest: "uploads/" });

router.get("/dashboard", authMiddleware, teacherController.getDashboard);
router.get("/analytics", authMiddleware, teacherController.getAnalytics);
router.get("/student-stats", authMiddleware, teacherController.getStudentStats);
router.post("/upload-pdf", authMiddleware, upload.single("pdf"), teacherController.uploadQuizPDF);

module.exports = router;
