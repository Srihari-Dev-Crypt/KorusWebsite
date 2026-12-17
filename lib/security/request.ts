export function requestRejection(request: Request): number | null {
  const url = new URL(request.url);
  if (url.href.length > 4096) return 414;
  let path: string;
  try { path = decodeURIComponent(url.pathname); } catch { return 400; }
  if (/(^|\/)\.(?!well-known(?:\/|$))/.test(path) ||
      /^\/(?:wrangler\.jsonc|package(?:-lock)?\.json|next\.config\.[^/]+|supabase\/|scripts\/|node_modules\/)/i.test(path)) return 404;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    if (request.headers.get('sec-fetch-site') === 'cross-site' ||
        request.headers.get('origin') !== url.origin) return 403;
    const length = request.headers.get('content-length');
    if (length && (!/^\d+$/.test(length) || Number(length) > 5 * 1024 * 1024)) return 413;
  }
  return null;
}

export class BodyLimitError extends Error {}

// Content-Length can be absent or false. Count actual bytes before parsing multipart data.
export async function limitedFormData(request: Request, limit: number): Promise<FormData> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data;'))
    throw new TypeError('Multipart form required');
  return new Response(await limitedBody(request,limit), {headers: {'Content-Type': request.headers.get('content-type')!}}).formData();
}

export async function limitedBody(request: Request, limit: number) {
  const reader = request.body?.getReader();
  if (!reader) throw new TypeError('Body required');
  const chunks: ArrayBuffer[] = [];
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); throw new BodyLimitError('Upload too large'); }
      chunks.push(Uint8Array.from(value).buffer);
    }
  } finally { reader.releaseLock(); }
  return new Blob(chunks);
}
