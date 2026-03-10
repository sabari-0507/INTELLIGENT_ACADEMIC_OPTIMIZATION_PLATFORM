const express = require("express");
const router = express.Router();
const quizController = require("../controllers/quizController");
const authMiddleware = require("../middleware/authMiddleware");

router.get("/", quizController.getQuizzes);
router.post("/", authMiddleware, quizController.createQuiz);
router.post("/:id/questions", authMiddleware, quizController.addQuestionsToQuiz);

module.exports = router;
