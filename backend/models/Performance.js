const mongoose = require("mongoose");

const performanceSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student" },
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz" },
    score: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Performance", performanceSchema);
