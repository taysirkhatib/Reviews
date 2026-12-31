// ATERA DEV'S PAGE: what moves on it. The page itself is index.html and works without this file, except the message
// that WhatsApp opens with and the marker in the top bar.
import "./styles/base.css";
import "./styles/bar.css";
import "./styles/hero.css";
import "./styles/devices.css";
import "./styles/services.css";
import "./styles/work.css";
import "./styles/steps.css";
import "./styles/contact.css";

const $ = (id) => document.getElementById(id);

// ── the form: writes the WhatsApp message (the number is the one in the button's own link) ──
const form = $("form");
const send = $("send");
const whatsapp = send.href;
function writeMessage() {
  const name = $("name").value.trim();
  const kind = form.querySelector("[name=kind]:checked");
  const lines = ["Hello Atera Dev", name && `My name is ${name}.`, kind && `I need: ${kind.value}.`, $("about").value.trim()];
  send.href = `${whatsapp}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;
}
form.addEventListener("input", writeMessage);
form.addEventListener("submit", (event) => event.preventDefault());
writeMessage();

// "Get a website" and the others: already chosen in the form
$("services").addEventListener("click", (event) => {
  const button = event.target.closest("[data-kind]");
  if (!button) return;
  $(button.dataset.kind).checked = true;
  writeMessage();
});

// ── the top bar: light after the first screen; its marker stands under the part you are in and follows the mouse ──
const bar = $("bar");
const nav = bar.querySelector("nav");
const mark = nav.querySelector("i");
const links = [...nav.querySelectorAll("a")];
let current = null;
let pointed = null;
function moveMark() {
  const link = pointed || current;
  mark.style.opacity = link ? 1 : 0;
  if (!link) return;
  mark.style.width = `${link.offsetWidth}px`;
  mark.style.translate = `${link.offsetLeft}px 0`;
}
function point(link) {
  pointed = link;
  moveMark();
}
function onScroll() {
  bar.classList.toggle("light", window.scrollY > 60);
  // (the contact part is the button's, not a link's: no marker there)
  const passed = [...links, bar.querySelector(".btn")].filter(
    (link) => $(link.hash.slice(1)).getBoundingClientRect().top < window.innerHeight * 0.45,
  );
  const last = passed[passed.length - 1];
  current = links.includes(last) ? last : null;
  links.forEach((link) => (link === current ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
  moveMark();
}
links.forEach((link) => {
  link.addEventListener("pointerenter", () => point(link));
  link.addEventListener("focus", () => point(link));
  link.addEventListener("blur", () => point(null));
});
nav.addEventListener("pointerleave", () => point(null));
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
document.fonts?.ready.then(moveMark);

// ── the phone's menu: closes on a pick, outside it, and with Escape ──
const menu = $("menu");
document.addEventListener("click", (event) => {
  if (event.target.closest("#menu a") || !event.target.closest("#menu")) menu.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") menu.open = false;
});
