const Quiz = require("../models/Quiz");

exports.getQuizzes = async (req, res) => {
  try {
    const { subject, level } = req.query;
    const filter = {};
    if (subject) filter.subject = subject;
    if (level) filter.level = level;
    const quizzes = await Quiz.find(filter).populate("createdBy", "name");
    return res.json(quizzes);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.createQuiz = async (req, res) => {
  try {
    const { title, subject, level, questions } = req.body;
    if (!title || !subject || !level || !questions?.length) {
      return res.status(400).json({ message: "Title, subject, level and questions required" });
    }
    const quiz = await Quiz.create({
      title,
      subject,
      level,
      questions,
      createdBy: req.user.id,
    });
    return res.status(201).json(quiz);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.addQuestionsToQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    if (quiz.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to edit this quiz" });
    }
    const { questions } = req.body;
    if (!Array.isArray(questions) || !questions.length) {
      return res.status(400).json({ message: "Questions array required" });
    }
    quiz.questions.push(...questions);
    await quiz.save();
    return res.json(quiz);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};
