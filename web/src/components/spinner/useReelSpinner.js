"use client";

import { useEffect, useRef, useState, useCallback } from "react";

// Long Part 2 cue-card sentences need to fit inside .reel-item's fixed
// max-height (see globals.css) — every item must render at the same height
// for the spin offset math below to land on the right one, so long text is
// hard-truncated by character count here (plain, reliable) rather than via
// CSS line-clamp on a nested span, which caused the reel to render visually
// empty mid-spin on real devices (a -webkit-box child fighting the parent's
// flex centering + font-size transition).
function truncateText(text, max = 90) {
  if (!text || text.length <= max) return text;
  return text.slice(0, max - 1).trimEnd() + "…";
}

// Logic vòng quay (tách khỏi ReelSpinner ở lát G để bản Cozy dùng chung).
// Ported from the reference project's TopicSpinner.astro vanilla-DOM script.
// Direct DOM manipulation (via refs) is kept for the strip's transform/transition,
// matching the original — this is an animation-heavy "slot machine" effect that
// doesn't benefit from React re-renders on every frame. Styling follows Wordly's
// convention of inline style={{}} + CSS custom properties (see globals.css for
// the .reel-item/.handle-arm class rules this component relies on).
export function useReelSpinner({ items, renderItem, onLanded, onSpinStart, disabled = false }) {
  const stripRef = useRef(null);
  const windowRef = useRef(null);
  const armRef = useRef(null);
  const itemsRef = useRef(items);
  const currentIndexRef = useRef(0);
  // Cached instead of re-queried from the DOM on every spin — .reel-item's
  // height is a fixed CSS value (see globals.css), so it only actually
  // changes at the sm: breakpoint, not per-spin. Querying it via
  // offsetHeight forces a synchronous layout flush right as we're about to
  // animate, which was contributing to the spin feeling janky.
  const itemHRef = useRef(160);
  const windowHRef = useRef(420);
  const [isSpinning, setIsSpinning] = useState(false);
  const [hasHinted, setHasHinted] = useState(false);

  useEffect(() => { itemsRef.current = items; }, [items]);

  const measure = useCallback(() => {
    const first = stripRef.current?.querySelector(".reel-item");
    if (first) itemHRef.current = first.offsetHeight;
    if (windowRef.current) windowHRef.current = windowRef.current.clientHeight;
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const buildStrip = useCallback(() => {
    const strip = stripRef.current;
    const list = itemsRef.current;
    if (!strip || list.length === 0) return;
    strip.innerHTML = "";
    const centerIdx = currentIndexRef.current;
    for (let i = -2; i <= 2; i++) {
      const idx = ((centerIdx + i) % list.length + list.length) % list.length;
      const div = document.createElement("div");
      div.className = "reel-item";
      div.textContent = truncateText(renderItem(list[idx]));
      strip.appendChild(div);
    }
    measure();
    const h = itemHRef.current;
    const offset = -2 * h + (windowHRef.current / 2 - h / 2);
    strip.style.transition = "none";
    strip.style.transform = `translateY(${offset}px)`;
  }, [renderItem, measure]);

  useEffect(() => {
    if (items.length > 0) {
      buildStrip();
      const t = setTimeout(() => setHasHinted(true), 800);
      return () => clearTimeout(t);
    }
  }, [items, buildStrip]);

  const spin = useCallback(() => {
    if (isSpinning || disabled || itemsRef.current.length === 0) return;
    // Let the parent commit the previous landed item into the excluded set
    // *now* (start of this spin) rather than right after the previous spin
    // landed — that's what keeps the just-landed item visible/spinnable
    // until the user spins again, instead of vanishing immediately.
    // onSpinStart can return a fresher item list synchronously (parent
    // recomputes it inline, not via a state update we'd otherwise have to
    // wait a render for) so this spin uses the up-to-date exclusion.
    const freshList = onSpinStart?.();
    const list = (freshList && freshList.length > 0) ? freshList : itemsRef.current;
    const strip = stripRef.current;
    if (!strip) return;

    setIsSpinning(true);
    setHasHinted(false);

    const target = Math.floor(Math.random() * list.length);
    currentIndexRef.current = target;

    // Fewer items and a shorter spin than before — this was creating 17-24
    // brand-new DOM nodes per spin and animating a ~1.4-1.9s transition over
    // all of them (plus per-item transitions on the ones nearest the landed
    // slot), which is what made the spin feel janky on real devices. 8-12
    // full rotations is still visually a "slot machine" spin, just cheaper.
    const spins = 8 + Math.floor(Math.random() * 5);
    const pool = [];
    for (let i = 0; i < spins + 5; i++) pool.push(list[Math.floor(Math.random() * list.length)]);
    pool[Math.floor(spins / 2)] = list[target];

    // Build all nodes on a detached fragment and append once — avoids
    // triggering a reflow per appendChild call (the previous loop appended
    // directly to the live, already-laid-out strip element).
    strip.innerHTML = "";
    const fragment = document.createDocumentFragment();
    pool.forEach((item) => {
      const div = document.createElement("div");
      div.className = "reel-item";
      div.textContent = truncateText(renderItem(item));
      fragment.appendChild(div);
    });
    strip.appendChild(fragment);

    strip.style.transition = "none";
    strip.style.transform = "translateY(0px)";

    // Height is cached (see `measure`) rather than re-read from the DOM here
    // — reading offsetHeight this close to an animated transform forces a
    // synchronous layout flush right as the browser is about to start
    // compositing the spin, which was a second source of jank.
    const h = itemHRef.current;
    const windowH = windowHRef.current;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const landedIdx = Math.floor(spins / 2);
        const offset = -landedIdx * h + (windowH / 2 - h / 2);
        strip.style.transition = `transform ${0.08 * spins}s cubic-bezier(0.17,0.67,0.35,1)`;
        strip.style.transform = `translateY(${offset}px)`;
      });
    });

    const duration = 80 * spins;
    setTimeout(() => {
      const allItems = strip.querySelectorAll(".reel-item");
      const landedIdx = Math.floor(spins / 2);

      // Only toggle the size/blur classes here — do NOT recompute/shift the
      // strip's transform afterward. The strip is already centered on
      // landedIdx from the pre-spin offset calc (using the uniform pre-scale
      // item height), and every item is horizontally centered via flexbox,
      // so the landed item's midpoint stays under the center-line as it
      // grows via the font-size transition. Recomputing the offset here used
      // each item's *current* (mid-transition, already-shrinking) height,
      // which drifted from the height basis the initial transform used —
      // that mismatch was what made the wrong-looking item appear "landed".
      allItems.forEach((el, i) => {
        el.classList.remove("landed", "neighbor", "far");
        const dist = Math.abs(i - landedIdx);
        if (dist === 0) el.classList.add("landed");
        else if (dist === 1) el.classList.add("neighbor");
        else el.classList.add("far");
      });

      onLanded?.(list[target]);
      setIsSpinning(false);
    }, duration + 100);
  }, [isSpinning, disabled, renderItem, onLanded, onSpinStart]);

  // ── Lever drag (desktop) ──
  useEffect(() => {
    const arm = armRef.current;
    if (!arm) return;
    const knob = arm.querySelector(".handle-knob");
    if (!knob) return;

    let dragging = false, startY = 0, currentRot = 0;
    const MAX_ROT = 40;

    const onDown = (e) => {
      if (isSpinning || disabled) return;
      dragging = true;
      startY = e.touches ? e.touches[0].clientY : e.clientY;
      arm.classList.add("grabbing");
      arm.classList.remove("spring-back", "hint");
      e.preventDefault();
    };
    const onMove = (e) => {
      if (!dragging) return;
      const y = e.touches ? e.touches[0].clientY : e.clientY;
      const delta = y - startY;
      currentRot = Math.max(0, Math.min(MAX_ROT, delta * 0.6));
      arm.style.transform = `rotate(${currentRot}deg)`;
      e.preventDefault();
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      arm.classList.remove("grabbing");
      arm.classList.add("spring-back");
      arm.style.transform = "rotate(0deg)";
      if (currentRot > 15) spin();
      currentRot = 0;
    };

    knob.addEventListener("mousedown", onDown);
    knob.addEventListener("touchstart", onDown, { passive: false });
    document.addEventListener("mousemove", onMove);
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("mouseup", onUp);
    document.addEventListener("touchend", onUp);
    return () => {
      knob.removeEventListener("mousedown", onDown);
      knob.removeEventListener("touchstart", onDown);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("touchend", onUp);
    };
  }, [spin, isSpinning, disabled]);

  const spinDisabled = isSpinning || disabled || items.length === 0;

  return { stripRef, windowRef, armRef, isSpinning, hasHinted, spin, spinDisabled };
}
