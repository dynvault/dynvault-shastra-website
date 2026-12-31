import Image from "next/image";
import { logos } from "@/content/media";

const sources = {
  ink: logos.horizontalInk,
  white: logos.horizontalWhite,
} as const;

type LogoProps = {
  variant?: keyof typeof sources;
  /** Rendered height in CSS pixels; width follows the official aspect ratio. */
  height?: number;
  className?: string;
  /** Load immediately (above the fold, e.g. in the header). */
  eager?: boolean;
};

/** SHASTRA horizontal logo: the official artwork, in white or in the ink of the shared Dynvault theme. */
export function Logo({ variant = "white", height = 24, className, eager = false }: LogoProps) {
  return (
    <Image
      className={className}
      src={sources[variant]}
      alt="SHASTRA"
      width={Math.round(height * logos.horizontalAspect)}
      height={height}
      loading={eager ? "eager" : undefined}
      unoptimized
    />
  );
}
