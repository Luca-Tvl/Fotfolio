export function slugify(text: string): string {
  return text
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_-]{3,30}$/.test(username);
}

export function suggestGridDimensions(
  naturalWidth: number,
  naturalHeight: number
): { w: number; h: number } {
  if (!naturalWidth || !naturalHeight) {
    return { w: 4, h: 4 };
  }
  const ratio = naturalWidth / naturalHeight;
  if (ratio >= 1.9) {
    return { w: 8, h: 4 };
  }
  if (ratio >= 1.25) {
    return { w: 6, h: 4 };
  }
  if (ratio <= 0.62) {
    return { w: 3, h: 6 };
  }
  if (ratio <= 0.85) {
    return { w: 4, h: 6 };
  }
  return { w: 4, h: 4 };
}
