"use client";

import { ProfileAvatar } from "@/components/me/profile-avatar";

type ProfileWidgetProps = {
  name: string;
  image: string | null;
  size: "sm" | "md" | "lg";
};

const avatarClass = {
  sm: "h-12 w-12",
  md: "h-16 w-16",
  lg: "h-20 w-20",
} as const;

const nameClass = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
} as const;

export function ProfileWidget({ name, image, size }: ProfileWidgetProps) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-3 py-4">
      <ProfileAvatar image={image} className={avatarClass[size]} />
      <p
        className={`max-w-full truncate text-center font-semibold text-ink ${nameClass[size]}`}
      >
        {name}
      </p>
    </div>
  );
}
