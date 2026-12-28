// A LOGO PICKED FROM THE COMPUTER, made small (it is shown at most 60 px high) and drawn again as a new picture, so nothing
// hidden in the file reaches the site. It is shown from this browser until the page is saved, then put in Storage.
import { keepLogo } from "./api";
import { ERRORS } from "./errors";
import { folderLogos } from "./start";

const MOST = 5 * 1024 * 1024; // bytes
const SIDE = 480; // px
const picked = new Map(); // its address in this browser → the picture

const load = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

// { data: an address to show it from, error }
export async function pickLogo(file) {
  if (!file.type.startsWith("image/") || file.size > MOST) return { data: null, error: ERRORS.picture };
  const source = URL.createObjectURL(file);
  try {
    const image = await load(source);
    // (a drawing, SVG, may have no size of its own)
    const [w, h] = [image.naturalWidth || SIDE, image.naturalHeight || SIDE];
    const scale = file.type.includes("svg") ? SIDE / Math.max(w, h) : Math.min(1, SIDE / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    // (Safari can't write WebP and gives a PNG)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.92));
    if (!blob) throw new Error("empty");
    const address = URL.createObjectURL(blob);
    picked.set(address, blob);
    return { data: address, error: null };
  } catch {
    return { data: null, error: ERRORS.picture };
  } finally {
    URL.revokeObjectURL(source);
  }
}

// Before a look is saved: a logo picked just now goes to Storage. { data: the look with its real address, error }
export async function sendLogo(shop, look) {
  const blob = picked.get(look.logo);
  // (a folder's own logo isn't saved: its address is another one on the shop's site)
  if (!blob) return { data: folderLogos.has(look.logo) ? { ...look, logo: "" } : look, error: null };
  const { data, error } = await keepLogo(shop, blob);
  if (error) return { data: null, error };
  picked.delete(look.logo);
  return { data: { ...look, logo: data }, error: null };
}
