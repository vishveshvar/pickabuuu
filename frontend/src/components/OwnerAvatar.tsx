import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";

interface OwnerAvatarProps {
  name?: string | null;
  photo?: string | null;
  className?: string;
  size?: string;
}

const AVATAR_COLORS = [
  "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300",
  "bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300",
  "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300",
  "bg-sky-500/15 border-sky-500/30 text-sky-700 dark:text-sky-300",
  "bg-indigo-500/15 border-indigo-500/30 text-indigo-700 dark:text-indigo-300",
  "bg-purple-500/15 border-purple-500/30 text-purple-700 dark:text-purple-300",
  "bg-teal-500/15 border-teal-500/30 text-teal-700 dark:text-teal-300",
];

export function OwnerAvatar({ name, photo, className, size = "h-5 w-5" }: OwnerAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const clean = (name || "").trim().replace(/^[^a-zA-Z0-9]+/, "");
  const initial = (clean[0] || "U").toUpperCase();

  const colorClass = useMemo(() => {
    const code = initial.charCodeAt(0) || 0;
    return AVATAR_COLORS[code % AVATAR_COLORS.length];
  }, [initial]);

  if (photo && !imgError) {
    return (
      <img
        src={photo}
        alt={name || "User profile"}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={cn(size, "rounded-full object-cover border border-border bg-background shrink-0", className)}
      />
    );
  }

  return (
    <div
      className={cn(
        size,
        "rounded-full border font-semibold text-[10px] grid place-items-center shrink-0 uppercase select-none leading-none",
        colorClass,
        className
      )}
    >
      {initial}
    </div>
  );
}
