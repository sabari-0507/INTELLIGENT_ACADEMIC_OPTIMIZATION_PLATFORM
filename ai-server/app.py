from flask import Flask, request, jsonify
import pickle
import os

app = Flask(__name__)


def load_model():
  model_path = os.path.join(os.path.dirname(__file__), "model.pkl")
  if not os.path.exists(model_path):
    return None
  try:
    with open(model_path, "rb") as f:
      return pickle.load(f)
  except Exception:
    return None


model = load_model()


@app.route("/predict", methods=["POST"])
def predict():
  """
  Expects JSON body with a dictionary of subject: mark pairs, e.g.
  { "math": 80, "science": 75, "english": 70 }
  """
  data = request.get_json() or {}
  scores = list(data.values())

  if not scores:
    return jsonify({"prediction": "Insufficient data"}), 200

  # If a trained model is available, try to use it
  if model is not None:
    try:
      import numpy as np

      arr = np.array(scores, dtype=float).reshape(1, -1)
      pred = model.predict(arr)
      prediction_value = pred[0] if hasattr(pred, "__iter__") else pred
      return jsonify({"prediction": str(prediction_value)}), 200
    except Exception:
      # Fall back to heuristic if model usage fails
      pass

  # Simple heuristic fallback based on average score
  avg = sum(float(s) for s in scores) / len(scores)
  if avg >= 80:
    label = "Excellent"
  elif avg >= 60:
    label = "Good"
  elif avg >= 40:
    label = "Average"
  else:
    label = "Needs Improvement"

  return jsonify({"prediction": label}), 200


if __name__ == "__main__":
  port = int(os.environ.get("PORT", 5001))
  app.run(host="0.0.0.0", port=port)
