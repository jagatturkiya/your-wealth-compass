import React, { useEffect, useRef } from "react";

export default function WelcomeSplash({
  variant = "admin", // "admin" | "referral"
  name = "",
  durationMs = 3200,
  onDone
}) {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const timer = setTimeout(() => {
      document.body.style.overflow = prevOverflow;
      if (typeof onDoneRef.current === "function") {
        onDoneRef.current();
      }
    }, durationMs);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, [durationMs]);

  const cleanName = (name || "").trim();
  const isAdmin = variant === "admin";

  return (
    <div
      className="ff-welcome-fullscreen"
      style={{ animationDuration: `${durationMs}ms` }}
      role="status"
      aria-live="polite"
    >
      {/* Ambient Background Design (subtle gold aura + fine compass rings + dot grid) */}
      <div className="ff-welcome-bg-grid" aria-hidden="true" />
      <div className="ff-welcome-bg-glow" aria-hidden="true" />
      <div className="ff-welcome-bg-ring ff-welcome-bg-ring-1" aria-hidden="true" />
      <div className="ff-welcome-bg-ring ff-welcome-bg-ring-2" aria-hidden="true" />

      <div
        className="ff-welcome-fullscreen-content"
        style={{ animationDuration: `${durationMs}ms` }}
      >
        {isAdmin ? (
          <>
            <div className="ff-welcome-eyebrow">Welcome to the Admin Panel</div>
            <h1 className="ff-welcome-fullscreen-text">
              Welcome,{" "}
              <span className="ff-serif-gold">{cleanName || "Super Admin"}</span>
            </h1>
          </>
        ) : (
          <>
            <h1 className="ff-welcome-fullscreen-text">
              Welcome to <span className="ff-serif-gold">Your Wealth Compass</span>
            </h1>
            {cleanName && (
              <div className="ff-welcome-advisor-line">
                <span className="ff-welcome-line" />
                <span className="ff-welcome-advisor-name">{cleanName}</span>
                <span className="ff-welcome-line" />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
