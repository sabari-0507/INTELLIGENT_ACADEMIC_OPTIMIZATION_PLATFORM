const axios = require("axios");

const AI_API =
  process.env.AI_SERVICE_URL || "http://localhost:5001/predict";

exports.predictPerformance = async (marks) => {
  try {
    const res = await axios.post(AI_API, marks);
    return res.data.prediction || res.data;
  } catch (err) {
    console.error("AI service error:", err.message);
    // Fallback simple heuristic if AI service is unavailable
    const scores = Object.values(marks || {});
    if (!scores.length) return "Insufficient data";
    const avg =
      scores.reduce((sum, val) => sum + Number(val || 0), 0) / scores.length;
    if (avg >= 80) return "Excellent";
    if (avg >= 60) return "Good";
    if (avg >= 40) return "Average";
    return "Needs Improvement";
  }
};
