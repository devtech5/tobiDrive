"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  value: number;
  onChange?: (v: number) => void;
  size?: "sm" | "md" | "lg";
};

const PX: Record<NonNullable<Props["size"]>, number> = { sm: 14, md: 20, lg: 28 };

function DisplayStar({ fill, px }: { fill: "full" | "half" | "empty"; px: number }) {
  return (
    <span
      className="relative inline-block flex-shrink-0"
      style={{ width: px, height: px, lineHeight: 1 }}
    >
      <span
        className="absolute inset-0 text-muted-foreground/30"
        style={{ fontSize: px, lineHeight: 1 }}
      >
        ★
      </span>
      {fill !== "empty" && (
        <span
          className="absolute inset-0 text-amber-400 overflow-hidden"
          style={{ fontSize: px, lineHeight: 1, width: fill === "half" ? "50%" : "100%" }}
        >
          ★
        </span>
      )}
    </span>
  );
}

export function StarRating({ value, onChange, size = "md" }: Props) {
  const [hover, setHover] = useState(0);
  const interactive = !!onChange;
  const display = interactive ? (hover || value) : value;
  const px = PX[size];

  return (
    <span
      className="inline-flex items-center gap-0.5"
      onMouseLeave={() => interactive && setHover(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        if (interactive) {
          return (
            <span
              key={star}
              style={{ width: px, height: px, fontSize: px, lineHeight: 1 }}
              className={cn(
                "inline-block select-none cursor-pointer transition-colors",
                display >= star ? "text-amber-400" : "text-muted-foreground/30",
              )}
              onClick={() => onChange(star)}
              onMouseEnter={() => setHover(star)}
            >
              ★
            </span>
          );
        }

        let fill: "full" | "half" | "empty" = "empty";
        if (display >= star) fill = "full";
        else if (display >= star - 0.5) fill = "half";

        return <DisplayStar key={star} fill={fill} px={px} />;
      })}
    </span>
  );
}
