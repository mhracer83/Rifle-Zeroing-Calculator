// @ts-check
import { createBold, getButton, getElement } from './dom.js';

// The dock hides once the form is mostly scrolled past, where the result card is near again.
const FORM_VISIBLE_FRACTION = 0.5;
const VISIBLE_CLASS = 'is-visible';

/**
 * @param {number} checkRangeYards
 * @param {string | null} impactText e.g. "0.63″ low"; null clears the dock.
 */
export function updateResultDock(checkRangeYards, impactText) {
  const text = getElement('result-dock-text');
  if (impactText === null) {
    text.replaceChildren();
    return;
  }
  text.replaceChildren(`At ${checkRangeYards} yd: `, createBold(impactText));
}

/**
 * On phones the result card sits above the form; this bar keeps the headline in view
 * while the user scrolls down through the inputs.
 */
export function setUpResultDock() {
  const dock = getElement('result-dock');
  const headline = getElement('result-headline');
  const form = getElement('calculator-form');
  const isFormInView = () => form.getBoundingClientRect().bottom > window.innerHeight * FORM_VISIBLE_FRACTION;

  const headlineObserver = new IntersectionObserver(([entry]) => {
    const isHeadlineScrolledAbove = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    dock.classList.toggle(VISIBLE_CLASS, isHeadlineScrolledAbove && isFormInView());
  });
  headlineObserver.observe(headline);

  window.addEventListener(
    'scroll',
    () => {
      if (!isFormInView()) dock.classList.remove(VISIBLE_CLASS);
    },
    { passive: true },
  );

  getButton('result-dock-button').addEventListener('click', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    getElement('results-card').scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });
}
