import type { AvatarProps as UIAvatarProps } from "@fransek/ui/avatar";
import { Avatar as UIAvatar } from "@fransek/ui/avatar";

export interface AvatarProps extends Omit<UIAvatarProps, "src" | "alt"> {
  user: { name: string; image?: string | null };
}

/**
 * A user's picture, or their initials on a colour of their own when they have
 * none. The colour comes from the name, so it stays the same everywhere.
 */
export function Avatar({ user, ...props }: AvatarProps) {
  return (
    <UIAvatar
      {...props}
      src={user.image ?? undefined}
      alt={user.name}
      style={{
        backgroundColor: `oklch(50% 0.1 ${hueOf(user.name)})`,
        color: "white",
      }}
    />
  );
}

function hueOf(name: string) {
  let hash = 0;
  for (const char of name) {
    hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
  }
  return Math.abs(hash) % 360;
}
