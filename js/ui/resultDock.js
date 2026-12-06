// @ts-check
import { createBold, getButton, getElement } from './dom.js';

// The dock hides once the form is mostly scrolled past, where the result card comes into view.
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
 * On phones the result card sits below the form; this bar shows the headline result
 * while the user works through the inputs, so each change's effect is visible at once.
 */
export function setUpResultDock() {
  const dock = getElement('result-dock');
  const form = getElement('calculator-form');
  let isHeadlineInView = false;
  const isFormInView = () => form.getBoundingClientRect().bottom > window.innerHeight * FORM_VISIBLE_FRACTION;
  const updateVisibility = () => dock.classList.toggle(VISIBLE_CLASS, !isHeadlineInView && isFormInView());

  const headlineObserver = new IntersectionObserver(([entry]) => {
    isHeadlineInView = entry.isIntersecting;
    updateVisibility();
  });
  headlineObserver.observe(getElement('result-headline'));
  window.addEventListener('scroll', updateVisibility, { passive: true });

  getButton('result-dock-button').addEventListener('click', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    getElement('results-card').scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });
}
