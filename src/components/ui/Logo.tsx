import Image from "next/image";
import { logos } from "@/content/media";

const sources = {
  emerald: logos.horizontalEmerald,
  white: logos.horizontalWhite,
  "tangerine-arrow": logos.horizontalTangerineArrow,
} as const;

type LogoProps = {
  variant?: keyof typeof sources;
  /** Rendered height in CSS pixels; width follows the official aspect ratio. */
  height?: number;
  className?: string;
  /** Load immediately (above the fold, e.g. in the header). */
  eager?: boolean;
};

/** Official SHASTRA horizontal logo, unaltered. */
export function Logo({ variant = "emerald", height = 24, className, eager = false }: LogoProps) {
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
