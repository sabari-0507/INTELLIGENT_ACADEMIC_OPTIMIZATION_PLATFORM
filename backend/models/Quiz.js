const mongoose = require("mongoose");

const quizSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    subject: { type: String, required: true },
    level: {
      type: String,
      enum: ["basic", "intermediate", "hard"],
      default: "basic",
    },
    questions: [
      {
        question: String,
        options: [String],
        answer: Number,
      },
    ],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Quiz", quizSchema);
