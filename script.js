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
const progress = document.querySelector(".scroll-progress");
burger.hidden = false;
function toggleMenu(open) {
  if (open) header.classList.remove("is-hidden");
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
}
burger.onclick = () => toggleMenu(burger.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", event => {
  if (!burger.contains(event.target)) toggleMenu(false);
});
document.addEventListener("focusin", event => {
  if (header.contains(event.target)) header.classList.remove("is-hidden");
  else toggleMenu(false);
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
let previousY = window.scrollY;
function updateScroll() {
  const distance = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const y = Math.min(distance, Math.max(0, window.scrollY));
  progress.style.transform = "scaleX(" + (distance ? y / distance : 0) + ")";

  if (previousY !== y) {
    const hide = y > previousY && y >= header.offsetHeight &&
      burger.getAttribute("aria-expanded") !== "true";
    header.classList.toggle("is-hidden", hide);
    previousY = y;
  }

  const end = y >= distance - 2;
  const active = end ? sections[sections.length - 1] :
    sections.filter(({ section }) => section.getBoundingClientRect().top <= header.offsetHeight + 40).pop();
  for (const entry of sections) {
    if (active === entry) entry.link.setAttribute("aria-current", "location");
    else entry.link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", updateScroll, { passive: true });
window.addEventListener("resize", updateScroll);
// Фильтры и ответы в FAQ меняют высоту страницы и без прокрутки.
if ("ResizeObserver" in window) new ResizeObserver(updateScroll).observe(document.body);
updateScroll();

const booking = document.querySelector(".booking");
const bookingLink = byId("bookingLink");
const telegramUrl = bookingLink.href.split("?")[0];
const defaultMessage = new URL(bookingLink.href).searchParams.get("text");

function updateBooking() {
  const selected = field => booking.querySelector(
    `[data-field="${field}"] [aria-pressed="true"]`
  )?.textContent.trim();
  const format = selected("format");
  const locationName = selected("location");
  const details = [];
  if (format) details.push(`Формат: ${format}`);
  if (locationName) details.push(`${format ? "локация" : "Локация"}: ${locationName}`);
  const message = details.length
    ? `Привет, Иван! Хочу на съёмку. ${details.join(", ")}. Подскажи по свободным датам?`
    : defaultMessage;
  bookingLink.href = telegramUrl + "?text=" + encodeURIComponent(message);
}

booking.addEventListener("click", event => {
  const chip = event.target.closest(".booking-chip");
  if (!chip) return;
  const row = chip.closest("[data-field]");
  const selected = row.querySelector('[aria-pressed="true"]');
  selected?.setAttribute("aria-pressed", "false");
  if (chip !== selected) chip.setAttribute("aria-pressed", "true");
  updateBooking();
});
booking.hidden = false;

// Без JavaScript ответы остаются видимыми. Каждый вопрос раскрывается независимо.
for (const question of document.querySelectorAll(".faq-question")) {
  const panel = byId(question.getAttribute("aria-controls"));
  function setExpanded(expanded) {
    question.setAttribute("aria-expanded", String(expanded));
    panel.inert = !expanded;
  }
  setExpanded(false);
  question.disabled = false;
  question.addEventListener("click", () => {
    panel.classList.add("is-interactive");
    setExpanded(panel.inert);
  });
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Запасной вариант для браузеров без доступа к Clipboard API.
    const active = document.activeElement;
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.className = "visually-hidden";
    document.body.append(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
      active?.focus({ preventScroll: true });
    }
  }
}

for (const button of document.querySelectorAll("[data-copy]")) {
  const label = button.querySelector("span");
  const isSite = button.dataset.copy === "site";
  button.dataset.label = label.textContent;
  button.dataset.feedback = isSite ? "Ссылка скопирована ✓" : "Ник скопирован ✓";
  button.hidden = false;
  let resetTimer;
  button.addEventListener("click", async () => {
    const value = isSite
      ? window.location.origin + window.location.pathname
      : byId("tgHandle").textContent.trim();
    const copied = await copyText(value);
    clearTimeout(resetTimer);
    label.textContent = copied ? button.dataset.feedback : "Не скопировано";
    button.classList.toggle("is-copied", copied);
    resetTimer = setTimeout(() => {
      button.classList.remove("is-copied");
      label.textContent = button.dataset.label;
    }, 2000);
  });
}
