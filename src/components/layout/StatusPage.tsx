import type { ReactNode } from "react";

type StatusPageProps = {
  code: string;
  title: string;
  text: string;
  children: ReactNode;
};

/** The shared layout of the not-found and error pages (inside the site's header and footer). */
export function StatusPage({ code, title, text, children }: StatusPageProps) {
  return (
    <section className="container status-page" aria-labelledby="status-title">
      <p className="status-code">{code}</p>
      <h1 id="status-title" className="status-title">
        {title}
      </h1>
      <p className="status-text">{text}</p>
      <div className="status-actions">{children}</div>
    </section>
  );
}

