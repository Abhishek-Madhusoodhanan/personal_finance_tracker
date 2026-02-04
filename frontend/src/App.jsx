import React, { useState } from "react";
import "./style.css"; // Import your CSS

export default function SituationReportFrontend() {
  const [apiKey, setApiKey] = useState("");
  const [situation, setSituation] = useState("");
  const [pdfFiles, setPdfFiles] = useState([]);
  const [imageFiles, setImageFiles] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");

  const API_BASE = "http://127.0.0.1:8000/api";

  // ---------------------------
  // File handlers
  // ---------------------------
  const handlePdfChange = (e) => setPdfFiles(Array.from(e.target.files));
  const handleImageChange = (e) => setImageFiles(Array.from(e.target.files));

  const clearQAs = () => {
    setQuestions([]);
    setAnswers({});
    setSummary("");
    setPdfUrl("");
  };

  // ---------------------------
  // Generate Questions
  // ---------------------------
  const generateQuestions = async () => {
    setError("");
    if (!situation.trim()) {
      setError("Please provide a situation description.");
      return;
    }

    setLoading(true);
    clearQAs();

    try {
      const fd = new FormData();
      fd.append("api_key", apiKey);
      fd.append("situation", situation);

      pdfFiles.forEach((file) => fd.append("file", file));
      imageFiles.forEach((file) => fd.append("image", file)); // image key for backend

      const res = await fetch(`${API_BASE}/generate-questions/`, {
        method: "POST",
        body: fd,
      });

      if (!res.ok) throw new Error("Failed to generate questions from backend.");

      const data = await res.json();
      setQuestions(Array.isArray(data.questions) ? data.questions : []);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unknown error generating questions");
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------
  // Generate Summary
  // ---------------------------
  const generateSummary = async () => {
    setError("");
    if (questions.length === 0) {
      setError("No questions to summarize. Generate questions first.");
      return;
    }

    const qa_pairs = questions.map((q) => ({ q, a: answers[q] ?? "" }));

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/generate-summary/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: apiKey, situation, qa_pairs }),
      });

      if (!res.ok) throw new Error("Failed to generate summary from backend.");
      const data = await res.json();
      setSummary(data.summary ?? "");
    } catch (err) {
      console.error(err);
      setError(err.message || "Unknown error generating summary");
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------
  // Save PDF
  // ---------------------------
  const savePdf = async () => {
    setError("");
    if (!summary.trim()) {
      setError("No summary available to save. Generate summary first.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("api_key", apiKey);
      fd.append("situation", situation);
      fd.append("summary", summary);

      pdfFiles.forEach((file) => fd.append("file", file));
      imageFiles.forEach((file) => fd.append("image", file));

      const res = await fetch(`${API_BASE}/save-pdf/`, {
        method: "POST",
        body: fd,
      });

      if (!res.ok) throw new Error("Failed to save PDF on backend.");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      setPdfUrl(url);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unknown error saving PDF");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1 className="title">Situation Report</h1>

      <div className="form-section">
        {/* Situation */}
        <div className="form-group">
          <label>Situation Description</label>
          <textarea
            value={situation}
            onChange={(e) => setSituation(e.target.value)}
            rows={6}
            placeholder="Describe the situation you want to analyse..."
          />
        </div>

        {/* PDFs */}
        <div className="form-group">
          <label>Upload PDF(s) for Context (optional)</label>
          <input
            type="file"
            accept="application/pdf"
            multiple
            onChange={handlePdfChange}
          />
          {pdfFiles.length > 0 && (
            <p className="file-info">
              Selected PDFs: {pdfFiles.map((f) => f.name).join(", ")}
            </p>
          )}
        </div>

        {/* Images */}
        <div className="form-group">
          <label>Upload Image(s) for Context (optional)</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageChange}
          />
          {imageFiles.length > 0 && (
            <p className="file-info">
              Selected Images: {imageFiles.map((f) => f.name).join(", ")}
            </p>
          )}
        </div>

        {/* Buttons */}
        <div className="button-group">
          <button
            onClick={generateQuestions}
            disabled={loading}
            className="btn btn-blue"
          >
            Generate Questions
          </button>

          <button
            onClick={generateSummary}
            disabled={loading || questions.length === 0}
            className="btn btn-green"
          >
            Generate Summary
          </button>

          <button
            onClick={savePdf}
            disabled={loading || !summary}
            className="btn btn-indigo"
          >
            Save PDF
          </button>

          <button
            onClick={() => {
              setApiKey("");
              setSituation("");
              setPdfFiles([]);
              setImageFiles([]);
              clearQAs();
              setError("");
            }}
            className="btn btn-gray"
          >
            Reset
          </button>
        </div>

        {loading && <p className="loading">Processing — please wait...</p>}
        {error && <p className="error">Error: {error}</p>}

        {/* Questions & Answers */}
        {questions.length > 0 && (
          <div className="qa-section">
            <h2>Generated Questions</h2>
            <div className="qa-list">
              {questions.map((q, idx) => (
                <div key={idx} className="qa-item">
                  <p>
                    <strong>
                      {idx + 1}. {q}
                    </strong>
                  </p>
                  <textarea
                    rows={3}
                    placeholder="Answer..."
                    value={answers[q] ?? ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [q]: e.target.value }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary */}
        {summary && (
          <div className="summary-section">
            <h2>Summary</h2>
            <div className="summary-box">
              <pre>{summary}</pre>
            </div>
          </div>
        )}

        {/* PDF Download */}
        {pdfUrl && (
          <div className="pdf-download">
            <a href={pdfUrl} target="_blank" rel="noreferrer">
              Download generated PDF
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
