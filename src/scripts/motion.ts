/**
 * Site-wide behaviour: smooth scrolling, entrance and scroll animations, the pointer follower,
 * magnetic buttons, the Kuala Lumpur clock and copy-to-clipboard.
 *
 * Everything that moves is skipped when the visitor prefers reduced motion; content is always
 * present in the HTML, so the page reads the same without this script.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const EXPO = "expo.out";

let lenis: Lenis | null = null;

/* ----------------------------------------------------------------------------------------- */
/* Small utilities that run regardless of motion preference                                   */
/* ----------------------------------------------------------------------------------------- */

const startClock = () => {
  const clocks = document.querySelectorAll<HTMLElement>("[data-clock]");
  if (clocks.length === 0) return;
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const update = () => {
    const time = format.format(new Date());
    clocks.forEach((clock) => {
      clock.textContent = time;
      clock.setAttribute("datetime", time);
    });
  };
  update();
  window.setInterval(update, 15000);
};

const enableCopyButtons = () => {
  document.querySelectorAll<HTMLButtonElement>("[data-copy]").forEach((button) => {
    const label = button.querySelector<HTMLElement>("[data-copy-label]");
    const status = document.querySelector<HTMLElement>(button.dataset.copyStatus ?? "");
    const original = label?.textContent ?? "";
    button.hidden = !navigator.clipboard;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy ?? "");
        if (label) label.textContent = "Copied";
        if (status) status.textContent = "Email address copied to the clipboard.";
      } catch {
        if (label) label.textContent = "Copy failed";
        if (status) status.textContent = "Could not copy. The address is shown on the page.";
      }
      window.setTimeout(() => {
        if (label) label.textContent = original;
      }, 2200);
    });
  });
};

const focusTarget = (target: HTMLElement) => {
  if (!target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  }
  target.focus({ preventScroll: true });
};

/** Same-page anchor links: smooth scroll when allowed, then move keyboard focus to the target. */
const handleAnchors = () => {
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest?.("a[href*='#']");
    if (!(link instanceof HTMLAnchorElement)) return;
    const url = new URL(link.href, window.location.href);
    const samePage =
      url.origin === window.location.origin &&
      url.pathname.replace(/\/?$/, "/") === window.location.pathname.replace(/\/?$/, "/");
    if (!samePage || !url.hash) return;
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!target) return;

    event.preventDefault();
    if (window.location.hash !== url.hash) window.history.pushState(null, "", url.hash);

    if (lenis) {
      lenis.scrollTo(target, {
        offset: 0,
        duration: 1.5,
        onComplete: () => focusTarget(target),
      });
    } else {
      target.scrollIntoView({ block: "start" });
      focusTarget(target);
    }
  });
};

/* ----------------------------------------------------------------------------------------- */
/* Motion                                                                                     */
/* ----------------------------------------------------------------------------------------- */

const startSmoothScroll = () => {
  lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  if (window.location.hash) {
    const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (target) lenis.scrollTo(target, { immediate: true });
  }
};

const revealOnScroll = () => {
  ScrollTrigger.batch("[data-reveal]", {
    start: "top 90%",
    once: true,
    onEnter: (batch) =>
      gsap.fromTo(
        batch,
        { opacity: 0, y: 36 },
        { opacity: 1, y: 0, duration: 1.1, ease: EXPO, stagger: 0.08, overwrite: true },
      ),
  });

  gsap.utils.toArray<HTMLElement>("[data-split]").forEach((element) => {
    if (element.closest("[data-hero]")) return;
    const words = element.querySelectorAll(".split-word__inner");
    ScrollTrigger.create({
      trigger: element,
      start: "top 88%",
      once: true,
      onEnter: () =>
        gsap.fromTo(
          words,
          { yPercent: 110, y: 0 },
          { yPercent: 0, duration: 1.2, ease: EXPO, stagger: 0.045 },
        ),
    });
  });
};

const animateHero = () => {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  const sceneLayer = document.querySelector<HTMLElement>("[data-scene-layer]");
  const header = document.querySelector<HTMLElement>(".site-header");
  const navBar = header?.querySelector<HTMLElement>(".nav");

  const intro = gsap.timeline({ defaults: { ease: EXPO } });
  if (sceneLayer) {
    intro.fromTo(sceneLayer, { scale: 1.22 }, { scale: 1, duration: 2.6, ease: "power3.out" }, 0);
  }
  // The header also holds the full-screen mobile menu, which is position: fixed. A transform on
  // the header would make the menu size itself to the header's 70px instead of the viewport, so
  // the header only fades and the slide runs on the inner bar, cleared once it lands.
  if (header) intro.fromTo(header, { opacity: 0 }, { opacity: 1, duration: 1 }, 0.2);
  if (navBar) {
    intro.fromTo(navBar, { y: -24 }, { y: 0, duration: 1, clearProps: "transform" }, 0.2);
  }
  if (!hero) return;

  const letters = hero.querySelectorAll(".hl-letter__in");
  const words = hero.querySelectorAll("[data-split] .split-word__inner");
  const entering = hero.querySelectorAll("[data-hero-in]");
  const leaving = hero.querySelectorAll("[data-hero-out]");
  const outer = hero.querySelectorAll(".hl-letter");

  if (letters.length > 0) {
    intro.fromTo(
      letters,
      { yPercent: 135, y: 0 },
      { yPercent: 0, duration: 1.1, stagger: { each: 0.02, from: "start" } },
      0.1,
    );
  }
  // Case-study titles use masked words rather than the home page's letter-by-letter headline.
  if (words.length > 0) {
    intro.fromTo(
      words,
      { yPercent: 110, y: 0 },
      { yPercent: 0, duration: 1.1, stagger: 0.05 },
      0.1,
    );
  }
  if (entering.length > 0) {
    intro.fromTo(
      entering,
      { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.9, stagger: 0.06 },
      0.35,
    );
  }

  // Scrolling away: letters drop out of their lines one by one, like the reference's headline.
  if (outer.length > 0) {
    gsap.to(outer, {
      yPercent: 165,
      ease: "none",
      stagger: { each: 0.012, from: "random" },
      scrollTrigger: { trigger: hero, start: "top top", end: "45% top", scrub: 0.6 },
    });
  }
  if (leaving.length > 0) {
    gsap.to(leaving, {
      opacity: 0,
      y: -40,
      ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "35% top", scrub: 0.6 },
    });
  }
};

const animateAbout = () => {
  const panel = document.querySelector<HTMLElement>("[data-about-panel]");
  if (!panel) return;
  gsap.fromTo(
    panel,
    { y: () => window.innerHeight * 0.35, scale: 0.9 },
    {
      y: 0,
      scale: 1,
      ease: "none",
      scrollTrigger: {
        trigger: panel,
        start: "top bottom",
        end: "top 12%",
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    },
  );
  const portrait = panel.querySelector<HTMLElement>("[data-parallax]");
  if (portrait) {
    gsap.fromTo(
      portrait,
      { yPercent: -8 },
      {
        yPercent: 8,
        ease: "none",
        scrollTrigger: { trigger: panel, start: "top bottom", end: "bottom top", scrub: true },
      },
    );
  }
};

const animateProjects = () => {
  const media = gsap.matchMedia();
  media.add("(min-width: 64rem) and (min-height: 54rem)", () => {
    const cards = gsap.utils.toArray<HTMLElement>("[data-project]");
    cards.forEach((card, index) => {
      const next = cards[index + 1];
      const inner = card.querySelector<HTMLElement>("[data-project-inner]");
      if (!next || !inner) return;
      gsap.to(inner, {
        scale: 0.93,
        "--dim": 0.6,
        ease: "none",
        scrollTrigger: {
          trigger: next,
          start: "top bottom",
          end: "top 12%",
          scrub: true,
        },
      });
    });
  });

  gsap.utils.toArray<HTMLElement>("[data-media]").forEach((frame) => {
    const image = frame.querySelector("img, [data-media-art]");
    gsap.fromTo(
      frame,
      { clipPath: "inset(10% 8% 10% 8% round 1.5rem)" },
      {
        clipPath: "inset(0% 0% 0% 0% round 1.125rem)",
        ease: "none",
        scrollTrigger: { trigger: frame, start: "top 95%", end: "top 35%", scrub: 0.6 },
      },
    );
    if (image) {
      gsap.fromTo(
        image,
        { yPercent: -4, scale: 1.09 },
        {
          yPercent: 4,
          scale: 1.09,
          ease: "none",
          scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true },
        },
      );
    }
  });
};

const experimentPreview = () => {
  const list = document.querySelector<HTMLElement>("[data-experiments]");
  const preview = document.querySelector<HTMLElement>("[data-experiment-preview]");
  if (!list || !preview || !finePointer) return;
  const images = Array.from(preview.querySelectorAll<HTMLElement>("[data-preview-key]"));
  const moveX = gsap.quickTo(preview, "x", { duration: 0.6, ease: "power3" });
  const moveY = gsap.quickTo(preview, "y", { duration: 0.6, ease: "power3" });

  list.querySelectorAll<HTMLElement>("[data-preview]").forEach((row) => {
    row.addEventListener("pointerenter", () => {
      images.forEach((image) =>
        image.classList.toggle("is-active", image.dataset.previewKey === row.dataset.preview),
      );
      gsap.to(preview, { autoAlpha: 1, scale: 1, duration: 0.45, ease: EXPO });
    });
    row.addEventListener("pointerleave", () =>
      gsap.to(preview, { autoAlpha: 0, scale: 0.85, duration: 0.35, ease: "power2.out" }),
    );
  });
  list.addEventListener("pointermove", (event) => {
    moveX(event.clientX + 24);
    moveY(event.clientY - 110);
  });
};

const pointerFollower = () => {
  const cursor = document.querySelector<HTMLElement>(".cursor");
  if (!cursor || !finePointer) return;
  const label = cursor.querySelector<HTMLElement>(".cursor__label");
  root.classList.add("has-cursor");
  const x = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
  const y = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });

  window.addEventListener(
    "pointermove",
    (event) => {
      x(event.clientX);
      y(event.clientY);
      cursor.classList.remove("is-hidden");
    },
    { passive: true },
  );
  document.documentElement.addEventListener("pointerleave", () =>
    cursor.classList.add("is-hidden"),
  );
  document.addEventListener("pointerover", (event) => {
    const target = event.target as Element | null;
    const labelled = target?.closest?.<HTMLElement>("[data-cursor-label]");
    const interactive = target?.closest?.("a, button, [role='button'], summary, label");
    cursor.classList.toggle("is-label", Boolean(labelled));
    cursor.classList.toggle("is-link", !labelled && Boolean(interactive));
    if (label) label.textContent = labelled?.dataset.cursorLabel ?? "";
  });
};

const magnetic = () => {
  if (!finePointer) return;
  document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((element) => {
    const x = gsap.quickTo(element, "x", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    const y = gsap.quickTo(element, "y", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    element.addEventListener("pointermove", (event) => {
      const bounds = element.getBoundingClientRect();
      x((event.clientX - (bounds.left + bounds.width / 2)) * 0.28);
      y((event.clientY - (bounds.top + bounds.height / 2)) * 0.28);
    });
    element.addEventListener("pointerleave", () => {
      x(0);
      y(0);
    });
  });
};

/**
 * Stacked project cards pin near the top on tall desktop screens. A card taller than the space
 * below the nav would be covered before its foot was read, so it pins higher (a negative top),
 * only once its last line is on screen.
 */
const fitStickyCards = () => {
  const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-project]"));
  if (cards.length === 0) return;
  const fit = () => {
    const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    cards.forEach((card, index) => {
      const preferred = (5.25 + index * 1.1) * rem;
      const fitted = window.innerHeight - card.offsetHeight - 1.5 * rem;
      if (fitted < preferred) card.style.setProperty("--stick", `${Math.round(fitted)}px`);
      else card.style.removeProperty("--stick");
    });
  };
  fit();
  const observer = new ResizeObserver(fit);
  cards.forEach((card) => observer.observe(card));
  window.addEventListener("resize", fit, { passive: true });
};

/* ----------------------------------------------------------------------------------------- */

fitStickyCards();
startClock();
enableCopyButtons();
handleAnchors();
document.addEventListener("menu:toggle", (event) => {
  const open = (event as CustomEvent<{ open: boolean }>).detail.open;
  if (open) lenis?.stop();
  else lenis?.start();
});

if (!reducedMotion) {
  startSmoothScroll();
  animateHero();
  revealOnScroll();
  animateAbout();
  animateProjects();
  experimentPreview();
  pointerFollower();
  magnetic();
  root.classList.add("motion-ready");
  window.addEventListener("load", () => ScrollTrigger.refresh());
} else {
  root.classList.remove("motion");
}
