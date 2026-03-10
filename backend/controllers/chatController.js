const ChatMessage = require("../models/ChatMessage");
const User = require("../models/User");
const Teacher = require("../models/Teacher");
const path = require("path");
const fs = require("fs");

// Ensure uploads/chat directory exists
const uploadDir = path.join(__dirname, "../uploads/chat");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

function getAccessibleRooms(userId, userRole, userClassNumber) {
  if (userRole === "teacher") {
    return Teacher.findOne({ user: userId })
      .select("classes classNumber")
      .lean()
      .then((t) => {
        if (!t) return [userClassNumber || "default"];
        const list = Array.isArray(t.classes) && t.classes.length ? t.classes : (t.classNumber ? [t.classNumber] : []);
        return list.length ? list : [userClassNumber || "default"];
      })
      .catch(() => [userClassNumber || "default"]);
  }
  return Promise.resolve([userClassNumber || "default"]);
}

function canAccessRoom(userId, userRole, userClassNumber, classNumber) {
  return getAccessibleRooms(userId, userRole, userClassNumber).then((rooms) =>
    rooms.includes(classNumber)
  );
}

exports.getRooms = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("classNumber role");
    const rooms = await getAccessibleRooms(req.user.id, user?.role, user?.classNumber);
    return res.json({ rooms: rooms || [] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("classNumber role");
    const requestedRoom = req.query.classNumber;
    const rooms = await getAccessibleRooms(req.user.id, user?.role, user?.classNumber);
    const classNumber = requestedRoom && rooms.includes(requestedRoom)
      ? requestedRoom
      : (rooms[0] || user?.classNumber || "default");

    const messages = await ChatMessage.find({ classNumber })
      .sort({ createdAt: 1 })
      .lean();

    return res.json(messages);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("name role classNumber");
    if (!user) return res.status(401).json({ message: "User not found" });

    const rooms = await getAccessibleRooms(req.user.id, user.role, user.classNumber);
    const bodyClass = req.body && req.body.classNumber;
    const classNumber = (bodyClass && rooms.includes(bodyClass))
      ? bodyClass
      : (rooms[0] || user.classNumber || "default");

    const { text } = req.body;
    let attachments = [];

    const allFiles = [];
    if (req.files) {
      ["file", "document", "audio"].forEach((field) => {
        const arr = req.files[field];
        if (Array.isArray(arr))
          arr.forEach((f) => allFiles.push({ ...f, field }));
      });
      attachments = allFiles.map((f) => ({
        type: f.field === "audio" || (f.mimetype && f.mimetype.startsWith("audio/")) ? "audio" : f.field === "document" ? "document" : "file",
        name: f.originalname || f.filename,
        url: `/uploads/chat/${f.filename}`,
        mimeType: f.mimetype,
        size: f.size,
      }));
    }

    const msg = await ChatMessage.create({
      classNumber,
      sender: req.user.id,
      senderName: user.name,
      senderRole: user.role,
      text: text || "",
      attachments,
    });

    const populated = await ChatMessage.findById(msg._id).lean();
    return res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const id = req.params.id;
    const msg = await ChatMessage.findById(id).lean();
    if (!msg) return res.status(404).json({ message: "Message not found" });
    const senderId = msg.sender != null ? String(msg.sender) : "";
    const currentUserId = String(req.user.id);
    if (senderId !== currentUserId) {
      return res.status(403).json({ message: "You can only delete your own messages" });
    }
    if (msg.attachments?.length) {
      const uploadsDir = path.join(__dirname, "../uploads");
      msg.attachments.forEach((a) => {
        const rel = (a.url || "").replace(/^\/+/, "").replace(/\//g, path.sep);
        const filePath = path.join(uploadsDir, rel);
        try {
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } catch (_) {}
      });
    }
    await ChatMessage.findByIdAndDelete(id);
    return res.json({ deleted: true, message: "Message deleted" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};
