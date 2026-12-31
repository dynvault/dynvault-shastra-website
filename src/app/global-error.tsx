"use client";

/**
 * A failure in the root layout itself: it replaces the whole document, so it
 * cannot rely on the site's stylesheet; plain inline styles in the brand
 * colours instead.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeContent: "center",
          gap: "1.5rem",
          padding: "2rem",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          color: "#080b12",
          background: "#ffffff",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "2rem" }}>Something went wrong.</h1>
        <p style={{ margin: 0 }}>The SHASTRA website could not be shown. Please try again.</p>
        <button
          type="button"
          onClick={reset}
          style={{ justifySelf: "start", padding: "0.75rem 1.5rem", border: 0, borderRadius: "0.5rem", font: "inherit", fontWeight: 600, color: "#ffffff", background: "#080b12", cursor: "pointer" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
