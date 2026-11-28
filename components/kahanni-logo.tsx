import type { SVGProps } from "react";

interface KahanniLogoProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  size?: number;
  tone?: "default" | "light";
}

/**
 * KAHANNI — "The Leaf-Nib Quill" emblem.
 * An olive leaf whose negative-space central vein forms a fountain-pen nib
 * above a terracotta ink drop and calligraphic stroke.
 */
export function KahanniLogo({
  size = 40,
  tone = "default",
  className,
  ...props
}: KahanniLogoProps) {
  const leafColor = tone === "light" ? "#d9c8a9" : "#526b50";
  const inkColor = tone === "light" ? "#e5a382" : "#a65e3f";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Leaf-Nib silhouette with true transparent negative-space vein & breather hole */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill={leafColor}
        d={[
          // Outer leaf + fountain-pen nib contour
          "M32 5",
          "C22.5 13 17 21.5 19.5 30.5",
          "C20.7 34.8 23.8 36.8 25.2 38.4",
          "L22.4 42.2",
          "L30.8 51.4",
          "L31.4 51.4",
          "L31.4 42.3",
          "C30.1 42 29.2 40.9 29.2 39.5",
          "C29.2 38.2 30.1 37.1 31.3 36.8",
          "L31.7 15.5",
          "C31.7 15.1 32.3 15.1 32.3 15.5",
          "L32.7 36.8",
          "C33.9 37.1 34.8 38.2 34.8 39.5",
          "C34.8 40.9 33.9 42 32.6 42.3",
          "L32.6 51.4",
          "L33.2 51.4",
          "L41.6 42.2",
          "L38.8 38.4",
          "C40.2 36.8 43.3 34.8 44.5 30.5",
          "C47 21.5 41.5 13 32 5Z",
        ].join(" ")}
      />

      {/* Terracotta ink dot */}
      <circle cx="32" cy="54.8" r="2.2" fill={inkColor} />

      {/* Delicate calligraphic story flourish */}
      <path
        d="M25.5 56.8C21.2 59.6 26.8 61.5 34.4 59.2C39.2 57.7 43.2 57.3 46.2 58.6"
        stroke={inkColor}
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
