"use client";

import { useEffect } from "react";
import { StatusPage } from "@/components/layout/StatusPage";
import { ButtonLink } from "@/components/ui/ButtonLink";

/** A failure while rendering a page: the site's header and footer stay, with a way to retry. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage code="Error" title="Something went wrong." text="This part of the page could not be shown. Please try again.">
      <button type="button" className="status-retry" onClick={reset}>
        Try again
      </button>
      <ButtonLink href="/" variant="outline" arrow="none">
        Back to SHASTRA
      </ButtonLink>
    </StatusPage>
  );
}
