const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true },
    classNumber: { type: String },
    classes: [{ type: String }], // multiple classes teacher teaches (e.g. ["10A", "10B"])
    subject: { type: String },
    department: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Teacher", teacherSchema);
