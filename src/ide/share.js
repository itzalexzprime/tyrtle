// A shared link carries the program in the part after "#", which is never sent to a server.
const MAX_SHARED = 100000;

const pipe = async (bytes, stream, limit) => {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return new Uint8Array(await new Blob(chunks).arrayBuffer());
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error('That shared program is too big.');
    }
    chunks.push(value);
  }
};

export async function encodeProgram(source) {
  const packed = await pipe(new TextEncoder().encode(source), new CompressionStream('deflate-raw'), Infinity);
  let binary = '';
  packed.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function decodeProgram(text) {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_SHARED));
}
