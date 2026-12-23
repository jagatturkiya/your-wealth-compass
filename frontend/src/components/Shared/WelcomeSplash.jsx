import React, { useEffect, useRef } from "react";

export default function WelcomeSplash({
  variant = "home", // "home" | "referral" | "admin"
  name = "",
  durationMs = 3000,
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
      <div
        className="ff-welcome-fullscreen-content"
        style={{ animationDuration: `${durationMs}ms` }}
      >
        {isAdmin ? (
          <>
            <div className="ff-welcome-eyebrow">
              Welcome to Your Wealth Compass Admin Panel
            </div>
            <h1 className="ff-welcome-fullscreen-text">
              <span className="ff-serif-gold">{cleanName || "Jagat Turkiya"}</span>
            </h1>
          </>
        ) : (
          <>
            <h1 className="ff-welcome-fullscreen-text">
              Welcome to <span className="ff-serif-gold">Your Wealth Compass</span>
            </h1>
            {variant === "referral" && cleanName && (
              <div className="ff-welcome-ref-subname">{cleanName}</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
