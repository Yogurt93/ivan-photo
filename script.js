"use strict";

const byId = id => document.getElementById(id);
const grid = byId("galleryGrid");
const photos = Array.from(grid.querySelectorAll(".photo-card"));
const filters = document.querySelector(".filters");
const slides = photos.filter(photo => photo.dataset.slide)
  .sort((a, b) => Number(a.dataset.slide) - Number(b.dataset.slide));
const heroFrame = byId("heroFrame");
const dialog = byId("lightbox");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const pad = number => String(number).padStart(2, "0");
let slideIndex = 0;
let viewerPhotos = [];
let viewerIndex = 0;

function showPhoto(target, card) {
  const source = card.querySelector("img");
  target.src = card.href;
  target.alt = source.alt;
  if (!reducedMotion.matches && target.animate) {
    target.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 250 });
  }
}

function changeSlide(step) {
  slideIndex = (slideIndex + step + slides.length) % slides.length;
  const card = slides[slideIndex];
  heroFrame.href = card.href;
  showPhoto(byId("heroImage"), card);
  byId("slideNumber").textContent = pad(slideIndex + 1);
  document.querySelector(".track").style.setProperty("--progress", (slideIndex + 1) / slides.length);
}

byId("slideTotal").textContent = pad(slides.length);
byId("slidePrev").onclick = () => changeSlide(-1);
byId("slideNext").onclick = () => changeSlide(1);
document.querySelector(".slide-controls").hidden = slides.length < 2;

filters.hidden = false;
filters.addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  const filter = button.dataset.filter;
  for (const option of filters.querySelectorAll("button")) {
    option.setAttribute("aria-pressed", String(button === option));
  }
  grid.dataset.filter = filter;
  for (const card of photos) {
    card.hidden = filter !== "all" && !card.dataset.tags.split(" ").includes(filter);
  }
  byId("galleryCount").textContent = photos.filter(card => !card.hidden).length;
});

// При просмотре из галереи сохраняем фильтр, у обложки своя подборка.
function changePhoto(step) {
  viewerIndex = (viewerIndex + step + viewerPhotos.length) % viewerPhotos.length;
  showPhoto(byId("lightboxImg"), viewerPhotos[viewerIndex]);
  byId("lightboxCount").textContent = pad(viewerIndex + 1) + " / " + pad(viewerPhotos.length);
}

for (const link of [heroFrame, ...photos]) {
  link.addEventListener("click", event => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    viewerPhotos = link === heroFrame ? slides : photos.filter(card => !card.hidden);
    viewerIndex = link === heroFrame ? slideIndex : viewerPhotos.indexOf(link);
    changePhoto(0);
    dialog.showModal();
  });
}

byId("lightboxClose").onclick = () => dialog.close();
byId("lightboxPrev").onclick = () => changePhoto(-1);
byId("lightboxNext").onclick = () => changePhoto(1);
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  if (viewerPhotos === slides && viewerIndex !== slideIndex) changeSlide(viewerIndex - slideIndex);
  byId("lightboxImg").removeAttribute("src");
});

function enableNavigation(area, move) {
  area.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    }
  });
  let start;
  area.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  area.addEventListener("touchend", event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 46 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      if (event.cancelable) event.preventDefault();
      move(dx < 0 ? 1 : -1);
    }
  }, { passive: false });
}
enableNavigation(dialog, changePhoto);
enableNavigation(document.querySelector(".featured"), changeSlide);

const burger = byId("burgerBtn");
const menu = byId("mainNav");
const header = document.querySelector(".site-header");
burger.hidden = false;
function toggleMenu(open) {
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
}
burger.onclick = () => toggleMenu(burger.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", event => {
  if (!burger.contains(event.target)) toggleMenu(false);
});
document.addEventListener("focusin", event => {
  if (!header.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && burger.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    burger.focus();
  }
});
matchMedia("(max-width: 800px)").addEventListener("change", () => toggleMenu(false));

const sections = Array.from(menu.querySelectorAll("a"), link => ({
  link, section: document.querySelector(link.hash)
}));
function highlightSection() {
  const end = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const active = end ? sections[sections.length - 1] :
    sections.filter(({ section }) => section.getBoundingClientRect().top <= header.offsetHeight + 40).pop();
  for (const entry of sections) {
    if (active === entry) entry.link.setAttribute("aria-current", "location");
    else entry.link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", highlightSection, { passive: true });
window.addEventListener("resize", highlightSection);
highlightSection();

const copyButton = byId("copyHandleBtn");
const handle = byId("tgHandle");
const copyStatus = byId("copyStatus");
let messageTimer;
copyButton.hidden = false;
copyButton.addEventListener("click", async () => {
  clearTimeout(messageTimer);
  let copied = false;
  try {
    await navigator.clipboard.writeText(handle.textContent.trim());
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(handle);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand("copy"); } catch { /* Ник остаётся выделенным. */ }
    if (copied) selection.removeAllRanges();
  }
  copyStatus.textContent = copied ? "Ник скопирован" : "Скопируй выделенный ник";
  messageTimer = setTimeout(() => { copyStatus.textContent = ""; }, 2400);
});
