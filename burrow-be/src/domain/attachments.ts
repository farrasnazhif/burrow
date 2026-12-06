// Copied from burrow-fe/src/domain/attachments.ts: the form checks first (instant feedback), the API decides.
export const ATTACHMENT_TYPES: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'application/pdf': ['pdf'],
};
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;

export const WRONG_TYPE = 'Only JPG, PNG, WebP or PDF can grow here.';
export const TOO_BIG = 'Too big to plant (over 5 MB). Try compressing it.';

/** Checks MIME type and extension together (a renamed .exe with an image MIME still fails). */
export function attachmentError(file: {
  name: string;
  type: string;
  size: number;
}): { status: 400 | 413; message: string } | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ATTACHMENT_TYPES[file.type]?.includes(ext))
    return { status: 400, message: WRONG_TYPE };
  if (file.size > ATTACHMENT_MAX_BYTES)
    return { status: 413, message: TOO_BIG };
  return null;
}

export const AVATAR_TYPES: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
};
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_WRONG_TYPE =
  'Only JPG, PNG or WebP photos work as avatars.';
export const AVATAR_TOO_BIG = 'Avatars can be up to 2 MB.';

export function avatarError(file: {
  name: string;
  type: string;
  size: number;
}): { status: 400 | 413; message: string } | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!AVATAR_TYPES[file.type]?.includes(ext))
    return { status: 400, message: AVATAR_WRONG_TYPE };
  if (file.size > AVATAR_MAX_BYTES)
    return { status: 413, message: AVATAR_TOO_BIG };
  return null;
}
