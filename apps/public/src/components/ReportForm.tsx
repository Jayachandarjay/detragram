"use client";
import { useState } from "react";
import { Ic } from "@/components/Icons";

const REASONS = [
  "Inappropriate content",
  "Copyright violation",
  "Misleading information",
  "Spam",
  "Harassment or abusive content",
  "Other",
];

export default function ReportForm({
  contentId,
  contentType,
  contentTitle,
}: {
  contentId: string;
  contentType: "video" | "post" | "photo";
  contentTitle: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentId,
          contentType,
          contentTitle,
          name,
          phone,
          reason,
          details,
          website: "",
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not submit report");
      setMessage("Thank you. Your report has been submitted.");
      setName("");
      setPhone("");
      setReason("");
      setDetails("");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tg-report">
      <button
        type="button"
        className="tg-report-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Ic.Flag size={13} />
        <span>{open ? "Close" : "Report"}</span>
      </button>

      {open && (
        <form className="tg-report-form" onSubmit={submit}>
          <h4>Report: {contentTitle}</h4>
          <div className="tg-field">
            <label htmlFor={`n-${contentId}`}>Full name</label>
            <input
              id={`n-${contentId}`}
              className="tg-input"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="tg-field">
            <label htmlFor={`p-${contentId}`}>Phone number</label>
            <input
              id={`p-${contentId}`}
              className="tg-input"
              required
              minLength={7}
              maxLength={25}
              placeholder="Include country code"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="tg-field">
            <label htmlFor={`r-${contentId}`}>Reason</label>
            <select
              id={`r-${contentId}`}
              className="tg-input"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              <option value="">Choose a reason</option>
              {REASONS.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </div>
          <div className="tg-field">
            <label htmlFor={`d-${contentId}`}>Additional details</label>
            <textarea
              id={`d-${contentId}`}
              className="tg-textarea"
              maxLength={2000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>
          <input
            aria-hidden="true"
            tabIndex={-1}
            autoComplete="off"
            name="website"
            style={{ position: "absolute", left: "-10000px" }}
          />
          <button type="submit" className="tg-btn-primary" disabled={busy}>
            {busy ? "Sending..." : "Send report"}
          </button>
          {message && (
            <p className="tg-report-msg" role="status">
              {message}
            </p>
          )}
          <p className="tg-report-hint">Your name and phone number are visible only to site administrators.</p>
        </form>
      )}
    </div>
  );
}
