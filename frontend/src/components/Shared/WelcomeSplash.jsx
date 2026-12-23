import React, { useEffect, useState, useCallback } from "react";
import { ShieldCheck, Sparkles, X } from "lucide-react";

export default function WelcomeSplash({
  variant = "admin", // "admin" | "referral"
  name = "",
  designation = "",
  durationMs = 3000,
  onDone
}) {
  const [exiting, setExiting] = useState(false);

  const dismiss = useCallback(() => {
    setExiting((prev) => {
      if (prev) return prev;
      setTimeout(() => {
        if (typeof onDone === "function") onDone();
      }, 420);
      return true;
    });
  }, [onDone]);

  useEffect(() => {
    const timer = setTimeout(() => {
      dismiss();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [durationMs, dismiss]);

  if (!name) return null;

  const isReferral = variant === "referral";

  return (
    <div
      className={`ff-welcome-overlay ${exiting ? "is-exiting" : ""}`}
      onClick={dismiss}
      role="status"
      aria-live="polite"
    >
      <div className="ff-welcome-aurora" />

      <div
        className={`ff-welcome-card ${exiting ? "is-exiting" : ""}`}
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
      >
        <button
          type="button"
          className="ff-welcome-close"
          onClick={dismiss}
          aria-label="Close welcome message"
        >
          <X size={16} />
        </button>

        <div className="ff-welcome-icon-ring">
          {isReferral ? <Sparkles size={28} /> : <ShieldCheck size={30} />}
        </div>

        <div className="ff-welcome-eyebrow">
          {isReferral ? "Personal Invitation" : "Workspace Authenticated"}
        </div>

        {isReferral ? (
          <>
            <h2 className="ff-welcome-title">
              Welcome to <span className="ff-serif-gold">Your Wealth Compass</span>
            </h2>
            <div className="ff-welcome-from">
              from <span className="ff-welcome-from-name">{name}</span>
            </div>
            {designation && (
              <div className="ff-welcome-designation">{designation}</div>
            )}
          </>
        ) : (
          <>
            <h2 className="ff-welcome-title">
              Welcome, <span className="ff-serif-gold">{name}</span>
            </h2>
            {designation && (
              <div className="ff-welcome-designation">{designation}</div>
            )}
            <p className="ff-welcome-sub">
              Preparing your advisory workspace...
            </p>
          </>
        )}

        <div className="ff-welcome-divider" />

        <div className="ff-welcome-progress-track">
          <div
            className="ff-welcome-progress-bar"
            style={{ animationDuration: `${durationMs}ms` }}
          />
        </div>

        <div className="ff-welcome-hint">Tap anywhere to continue</div>
      </div>
    </div>
  );
}
