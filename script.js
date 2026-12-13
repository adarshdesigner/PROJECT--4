"use strict";

const $ = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* Mobile navigation */
document.documentElement.classList.add("js");

const menu = $("#menuButton");
const links = $("#navLinks");
const mobile = window.matchMedia("(max-width: 760px)");

function setMenu(open) {
  links.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close" : "Menu";
}

function syncMenu() {
  menu.hidden = !mobile.matches;
  setMenu(false);
}

syncMenu();
mobile.addEventListener("change", syncMenu);
menu.addEventListener("click", () => {
  setMenu(menu.getAttribute("aria-expanded") !== "true");
});
links.addEventListener("click", () => setMenu(false));
document.addEventListener("click", (event) => {
  if (!event.target.closest(".nav")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

/* Pointer-driven depth on desktops; static layered depth on touchscreens. */
const scene = $("#scene");
const rig = $("#rig");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
let frame = 0;
let pointerX = 0;
let pointerY = 0;

function resetTilt() {
  cancelAnimationFrame(frame);
  frame = 0;
  rig.style.removeProperty("--rx");
  rig.style.removeProperty("--ry");
}

scene.addEventListener("pointermove", (event) => {
  if (!finePointer.matches || reducedMotion.matches) return;
  pointerX = event.clientX;
  pointerY = event.clientY;
  if (frame) return;

  frame = requestAnimationFrame(() => {
    const rect = scene.getBoundingClientRect();
    const x = (pointerX - rect.left) / rect.width - 0.5;
    const y = (pointerY - rect.top) / rect.height - 0.5;
    rig.style.setProperty("--rx", `${2 - y * 8}deg`);
    rig.style.setProperty("--ry", `${-6 + x * 12}deg`);
    frame = 0;
  });
});
scene.addEventListener("pointerleave", resetTilt);
reducedMotion.addEventListener("change", resetTilt);

/* The HTML plan cards are the single source for pricing. */
const cards = all(".plan");
const pass = $("#passSelect");
const cycle = $("#cycleSelect");
const total = $("#total");
const form = $("#joinForm");
const visitor = $("#visitor");
const rupees = new Intl.NumberFormat("en-IN");

function cost(card) {
  const amount = Number(card.dataset.price) * (cycle.value === "annual" ? 10 : 1);
  return `₹${rupees.format(amount)}`;
}

function syncPlans() {
  const unit = cycle.value === "annual" ? "year" : "month";

  cards.forEach((card) => {
    const selected = card.dataset.plan === pass.value;
    card.classList.toggle("selected", selected);

    const price = card.querySelector(".price");
    const suffix = document.createElement("small");
    suffix.textContent = `/ ${unit}`;
    price.replaceChildren(`${cost(card)} `, suffix);

    if (selected) total.textContent = `${pass.value} · ${cost(card)} / ${unit}`;
  });

  all("[data-cycle]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.cycle === cycle.value));
  });
}

all("[data-cycle]").forEach((button) => {
  button.addEventListener("click", () => {
    cycle.value = button.dataset.cycle;
    syncPlans();
  });
});

cards.forEach((card) => {
  card.querySelector(".choose").addEventListener("click", () => {
    pass.value = card.dataset.plan;
    syncPlans();
  });
});
pass.addEventListener("change", syncPlans);
cycle.addEventListener("change", syncPlans);
syncPlans();

/* WhatsApp only opens after a valid form submission. */
$("#waButton").disabled = false;
visitor.addEventListener("input", () => visitor.setCustomValidity(""));

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = visitor.value.trim();
  if (!name) {
    visitor.setCustomValidity("Please enter your first name.");
    visitor.reportValidity();
    return;
  }

  const goal = $("#goal").value.trim();
  const message = [
    `Hi Adarsh, I’m ${name}.`,
    "I’m enquiring about the APEX Athletics demo website.",
    `Selected pass: ${total.textContent}.`,
    goal ? `Training goal: ${goal}` : ""
  ].filter(Boolean).join("\n");

  window.location.assign(
    `https://wa.me/918640070690?text=${encodeURIComponent(message)}`
  );
});

/* One-shot reveals and counters. Content is visible even without animation. */
if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      observer.unobserve(target);

      if (!target.hasAttribute("data-count")) {
        target.classList.add("reveal");
        return;
      }

      const end = Number(target.dataset.count);
      const start = performance.now();
      function count(now) {
        const progress = Math.min(1, (now - start) / 500);
        target.textContent = String(Math.round(end * progress));
        if (progress < 1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    });
  }, { threshold: 0.2 });

  all(".section h2, [data-count]").forEach((element) => observer.observe(element));
}
