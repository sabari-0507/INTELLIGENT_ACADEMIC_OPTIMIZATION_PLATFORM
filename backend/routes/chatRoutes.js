const express = require("express");
const router = express.Router();
const chatController = require("../controllers/chatController");
const authMiddleware = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDir = path.join(__dirname, "../uploads/chat");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    let ext = path.extname(file.originalname || "");
    if (!ext && file.mimetype) {
      const mimeMap = { "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png", "audio/mpeg": ".mp3", "audio/wav": ".wav" };
      ext = mimeMap[file.mimetype] || "";
    }
    const unique = Date.now() + "-" + Math.random().toString(36).slice(2);
    cb(null, unique + (ext || ".bin"));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
});

router.get("/health", (req, res) => res.json({ ok: true }));
router.get("/rooms", authMiddleware, chatController.getRooms);
router.get("/messages", authMiddleware, chatController.getMessages);
router.delete("/messages/:id", authMiddleware, chatController.deleteMessage);
router.post(
  "/messages",
  authMiddleware,
  upload.fields([
    { name: "file", maxCount: 5 },
    { name: "document", maxCount: 5 },
    { name: "audio", maxCount: 5 },
  ]),
  chatController.sendMessage
);

module.exports = router;
