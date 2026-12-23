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

  const isAdminWithName = variant === "admin" && name && name.trim();

  return (
    <div
      className="ff-welcome-fullscreen"
      style={{ animationDuration: `${durationMs}ms` }}
      role="status"
      aria-live="polite"
    >
      <h1
        className="ff-welcome-fullscreen-text"
        style={{ animationDuration: `${durationMs}ms` }}
      >
        {isAdminWithName ? (
          <>
            Welcome <span className="ff-serif-gold">{name.trim()}</span> to Your Wealth Compass
          </>
        ) : (
          <>
            Welcome to <span className="ff-serif-gold">Your Wealth Compass</span>
          </>
        )}
      </h1>
    </div>
  );
}
