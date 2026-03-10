const Student = require("../models/Student");
const fs = require("fs");
const pdf = require("pdf-parse");
const Quiz = require("../models/Quiz");
const Performance = require("../models/Performance");

exports.getDashboard = async (req, res) => {
  try {
    const myQuizzes = await Quiz.countDocuments({ createdBy: req.user.id });
    const totalAttempts = await Performance.countDocuments();
    return res.json({
      message: "Teacher dashboard",
      myQuizzes,
      totalAttempts,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.getAnalytics = async (req, res) => {
  try {
    const myQuizzes = await Quiz.find({ createdBy: req.user.id })
      .select("title subject level questions")
      .lean();
    const bySubject = {};
    myQuizzes.forEach((q) => {
      const key = `${q.subject}-${q.level}`;
      if (!bySubject[key]) bySubject[key] = { subject: q.subject, level: q.level, count: 0, questions: 0 };
      bySubject[key].count += 1;
      bySubject[key].questions += (q.questions || []).length;
    });
    return res.json({
      quizzes: myQuizzes,
      summary: Object.values(bySubject),
      totalQuizzes: myQuizzes.length,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.uploadQuizPDF = async (req, res) => {
  let filePath = null;
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No PDF file uploaded" });
    }

    filePath = req.file.path;
    const absPath = require("path").isAbsolute(filePath) ? filePath : require("path").join(process.cwd(), filePath);
    const dataBuffer = fs.readFileSync(absPath);
    const data = await pdf(dataBuffer);
    const text = (data && data.text) ? data.text : "";

    try { if (fs.existsSync(absPath)) fs.unlinkSync(absPath); } catch (_) {}

    // Basic Parsing Strategy:
    // 1. Split by lines
    // 2. Identify Questions starting with "Q" or Number
    // 3. Identify Options starting with A), B), etc.
    // 4. Identify Answer
    // NOTE: This is a heuristic parser.
    const questions = [];
    const lines = text.split("\n").filter(l => l.trim());

    let currentQ = null;

    lines.forEach(line => {
      line = line.trim();
      // Match question start (e.g., "1. What is..." or "Q1. ...")
      if (/^(\d+[\.\)]|Q\d+[\.\)])/i.test(line)) {
        if (currentQ) questions.push(currentQ);
        currentQ = {
          question: line.replace(/^(\d+[\.\)]|Q\d+[\.\)])\s*/, ""),
          options: [],
          answer: 0
        };
      } else if (currentQ) {
        // Match options (e.g., "a) option" or "A. option")
        const optMatch = line.match(/^([a-dA-D])[\.\)]\s*(.*)/);
        if (optMatch) {
          currentQ.options.push(optMatch[2]);
        } else if (/^Answer:\s*([a-dA-D])/i.test(line)) {
          // Match Answer line
          const ansChar = line.match(/^Answer:\s*([a-dA-D])/i)[1].toLowerCase();
          const map = { a: 0, b: 1, c: 2, d: 3 };
          currentQ.answer = map[ansChar] || 0;
        } else {
          // Continuation of question or option?
          // For simplicity, append to question if no options yet
          if (currentQ.options.length === 0) {
            currentQ.question += " " + line;
          }
        }
      }
    });
    if (currentQ) questions.push(currentQ);

    if (questions.length === 0) {
      return res.status(400).json({ message: "No questions found in PDF. Use format: 1. Question text? a) Option b) Option Answer: a" });
    }
    return res.json({ questions });
  } catch (err) {
    console.error(err);
    if (filePath) {
      try { const p = require("path").join(process.cwd(), filePath); if (fs.existsSync(p)) fs.unlinkSync(p); } catch (_) {}
    }
    return res.status(500).json({ message: err.message || "Failed to parse PDF. Ensure the file is a valid PDF with text (not only images)." });
  }
};

exports.getStudentStats = async (req, res) => {
  try {
    // 1. Find the teacher profile to get their classNumber
    const teacher = await require("../models/Teacher").findOne({ user: req.user.id });
    console.log("DEBUG StudentStats - Teacher:", teacher);

    // Let's filter by classNumber if the teacher has one
    let studentQuery = {};
    if (teacher && teacher.classNumber) {
      studentQuery.classNumber = teacher.classNumber;
    }

    const students = await Student.find(studentQuery).populate("user", "email");

    const stats = students.map(s => {
      let marks = s.marks;
      // Normalize marks map/object
      if (marks && typeof marks.toObject === "function") marks = marks.toObject();
      else if (!marks) marks = {};

      const values = Object.values(marks).filter(v => typeof v === 'number');
      const avg = values.length ? (values.reduce((a, b) => a + b, 0) / values.length) : 0;

      return {
        id: s._id,
        name: s.name,
        email: s.user ? s.user.email : "No Email",
        attendance: s.attendance || 0,
        avgMark: Number(avg.toFixed(1)),
        marks
      };
    });

    // Sort by avgMark desc
    stats.sort((a, b) => b.avgMark - a.avgMark);

    return res.json(stats);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};
