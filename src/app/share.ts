// Plan <-> Link: JSON, mit deflate komprimiert, als base64url. Steht im #-Teil der URL,
// der vom Browser nie an einen Server geschickt wird.

export async function encodeShare(data: unknown): Promise<string> {
  const stream = new Response(JSON.stringify(data)).body!.pipeThrough(
    new CompressionStream('deflate-raw'),
  );
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b); // Schleife statt Spread: kein Stack-Überlauf bei großen Plänen
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function decodeShare(code: string): Promise<unknown> {
  const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) =>
    c.charCodeAt(0),
  );
  const stream = new Response(bytes).body!.pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(stream).text());
}
