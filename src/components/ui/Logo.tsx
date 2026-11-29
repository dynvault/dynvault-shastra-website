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
};

/** Official SHASTRA horizontal logo, unaltered. */
export function Logo({ variant = "emerald", height = 24, className }: LogoProps) {
  return (
    <Image
      className={className}
      src={sources[variant]}
      alt="SHASTRA"
      width={Math.round(height * logos.horizontalAspect)}
      height={height}
      unoptimized
    />
  );
}
