import type { Metadata } from "next";
import { StatusPage } from "@/components/layout/StatusPage";
import { ButtonLink } from "@/components/ui/ButtonLink";

export const metadata: Metadata = { title: "Page not found — SHASTRA" };

export default function NotFound() {
  return (
    <StatusPage code="404" title="This page could not be found." text="The page may have moved. SHASTRA's story starts on the home page.">
      <ButtonLink href="/">Back to SHASTRA</ButtonLink>
    </StatusPage>
  );
}
