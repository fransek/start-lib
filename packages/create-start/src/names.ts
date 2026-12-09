/**
 * The npm package name for a project directory: its last segment, lowercased,
 * with anything npm rejects turned into hyphens.
 */
export function toPackageName(directory: string): string {
  const base =
    directory
      .replace(/[\\/]+$/, "")
      .split(/[\\/]/)
      .pop() ?? "";
  return (
    base
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._~-]+/g, "-")
      .replace(/^[._-]+|-+$/g, "") || "start-app"
  );
}

/** The human-readable name for a package name: `my-cool-app` → `My cool app`. */
export function toDisplayName(packageName: string): string {
  const words = packageName
    .replace(/^@[^/]+\//, "")
    .split(/[-_.~]+/)
    .filter(Boolean)
    .join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Why npm would reject `name`, or `undefined` if it is a valid package name. */
export function validatePackageName(name: string): string | undefined {
  if (name.length === 0) return "must not be empty";
  if (name.length > 214) return "must be at most 214 characters";
  if (name !== name.toLowerCase()) return "must be lowercase";
  if (
    !/^(?:@[a-z0-9-*~][a-z0-9-*._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/.test(name)
  ) {
    return "may only contain lowercase letters, digits, and - . _ ~";
  }
  return undefined;
}
