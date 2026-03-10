const express = require("express");
const router = express.Router();
const studentController = require("../controllers/studentController");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/predict", studentController.predictPerformance);
router.get("/:id/improve", studentController.getAreasToImprove);
router.get("/:id", studentController.getStudentById);

module.exports = router;
