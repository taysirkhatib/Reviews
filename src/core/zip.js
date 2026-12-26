// A ZIP FILE of texts or bytes, not made smaller: [[name, text or Uint8Array], …] → a Blob. (https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT)
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n;
});
function crc32(bytes) {
  let crc = ~0;
  for (const byte of bytes) crc = (crc >>> 8) ^ TABLE[(crc ^ byte) & 255];
  return ~crc >>> 0;
}
// numbers of 2 or 4 bytes, the small end first: [[value, bytes], …]
function header(fields) {
  const view = new DataView(new ArrayBuffer(fields.reduce((n, [, size]) => n + size, 0)));
  let at = 0;
  for (const [value, size] of fields) {
    if (size === 4) view.setUint32(at, value, true);
    else view.setUint16(at, value, true);
    at += size;
  }
  return new Uint8Array(view.buffer);
}

export function zip(files, now = new Date()) {
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const [content, list] = [[], []];
  let at = 0;
  for (const [name, what] of files) {
    const [title, bytes] = [name, what].map((v) => (typeof v === "string" ? new TextEncoder().encode(v) : v));
    // what both of its headers say: version, UTF-8 names, not compressed, when, checksum, sizes
    const same = [[20, 2], [0x800, 2], [0, 2], [time, 2], [day, 2], [crc32(bytes), 4], [bytes.length, 4], [bytes.length, 4], [title.length, 2], [0, 2]];
    const start = header([[0x04034b50, 4], ...same]);
    content.push(start, title, bytes);
    list.push(header([[0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), title);
    at += start.length + title.length + bytes.length;
  }
  const size = list.reduce((n, part) => n + part.length, 0);
  const end = header([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]]);
  return new Blob([...content, ...list, end], { type: "application/zip" });
}
