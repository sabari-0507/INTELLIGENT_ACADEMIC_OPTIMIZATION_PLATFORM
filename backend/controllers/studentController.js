const Student = require("../models/Student");
const aiService = require("../services/aiService");

// GET /api/students/:id
// Here :id is the user id; we fetch the Student document linked to that user
exports.getStudentById = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findOne({ user: id });

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.json(student);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

// POST /api/students/predict
exports.predictPerformance = async (req, res) => {
  try {
    const marks = req.body;

    const prediction = await aiService.predictPerformance(marks);

    return res.json({ prediction });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "AI prediction failed" });
  }
};

// GET /api/students/:id/improve - subjects/domains to improve (below 70%)
const IMPROVE_THRESHOLD = 70;

exports.getAreasToImprove = async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.params.id });
    if (!student) return res.status(404).json({ message: "Student not found" });
    let marks = student.marks;
    if (marks && typeof marks.toObject === "function") marks = marks.toObject();
    else if (marks instanceof Map) marks = Object.fromEntries(marks);
    else if (!marks || Array.isArray(marks)) marks = {};
    const entries = Object.entries(marks);
    const needImprovement = entries
      .filter(([, score]) => Number(score) < IMPROVE_THRESHOLD)
      .map(([subject, score]) => ({ subject, score: Number(score) }));
    const strong = entries
      .filter(([, score]) => Number(score) >= IMPROVE_THRESHOLD)
      .map(([subject, score]) => ({ subject, score: Number(score) }));
    return res.json({ needImprovement, strong });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};
