const CHARSET = "abcdefghijkmnpqrstuvwxyz23456789";

export function generateSlug(length = 8): string {
  let slug = "";
  for (let i = 0; i < length; i++) {
    slug += CHARSET[Math.floor(Math.random() * CHARSET.length)];
  }
  return slug;
}
