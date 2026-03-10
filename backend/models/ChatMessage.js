const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema({
  type: { type: String, enum: ["file", "document", "audio"], required: true },
  name: { type: String, required: true },
  url: { type: String, required: true },
  mimeType: { type: String },
  size: { type: Number },
}, { _id: false });

const chatMessageSchema = new mongoose.Schema(
  {
    classNumber: { type: String, required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    senderName: { type: String, required: true },
    senderRole: { type: String, enum: ["student", "teacher", "admin"], required: true },
    text: { type: String, default: "" },
    attachments: [attachmentSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("ChatMessage", chatMessageSchema);
