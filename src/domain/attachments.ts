/** Upload rules shared by the form (instant feedback) and the API (the real check). */
export const ATTACHMENT_TYPES: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "application/pdf": ["pdf"],
};
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;

export const WRONG_TYPE = "Only JPG, PNG, WebP or PDF can grow here.";
export const TOO_BIG = "Too big to plant (over 5 MB). Try compressing it.";

/** Checks MIME type and extension together (a renamed .exe with an image MIME still fails). */
export function attachmentError(file: { name: string; type: string; size: number }): { status: 400 | 413; message: string } | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ATTACHMENT_TYPES[file.type]?.includes(ext)) return { status: 400, message: WRONG_TYPE };
  if (file.size > ATTACHMENT_MAX_BYTES) return { status: 413, message: TOO_BIG };
  return null;
}
