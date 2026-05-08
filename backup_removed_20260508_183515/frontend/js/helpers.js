/**
 * helpers.js
 * ──────────────────────────────────────────────────────────────────
 * Pure utility functions with no side effects.
 * These are loaded early (after api.js/auth.js) so every page module
 * can safely call them without import order issues.
 *
 * Exports:
 *   getSplitLabel(split)   — "push" → "Push Day"
 *   getSplitCls(split)     — "push" → CSS class name
 *   capitalize(str)        — "bicep_curl" → "Bicep Curl"
 *   formatDate(date)       — Date → "Monday, 8 May"
 *   clamp(val, min, max)   — numeric clamp
 */

// ── Workout split display helpers ─────────────────────────────────

/**
 * getSplitLabel
 * Convert an internal split key into a human-readable label.
 *
 * @param  {string} split  e.g. "push", "pull", "legs"
 * @returns {string}       e.g. "Push Day"
 */
function getSplitLabel(split) {
  const MAP = {
    push:       'Push Day',
    pull:       'Pull Day',
    legs:       'Leg Day',
    upper:      'Upper Body',
    lower:      'Lower Body',
    full_body:  'Full Body',
    rest:       'Rest Day',
  };
  return MAP[split] || (split ? split.replace(/_/g, ' ') : 'Workout');
}

/**
 * getSplitCls
 * Return the CSS class name for a split badge (colour coding).
 *
 * @param  {string} split
 * @returns {string}  CSS class name
 */
function getSplitCls(split) {
  const MAP = {
    push:      'split-push',
    upper:     'split-push',
    pull:      'split-pull',
    legs:      'split-legs',
    lower:     'split-legs',
    full_body: 'split-push',
    rest:      'split-rest',
  };
  return MAP[split] || 'split-rest';
}

// ── String utilities ──────────────────────────────────────────────

/**
 * capitalize
 * Convert snake_case or any string to Title Case.
 *
 * Examples:
 *   capitalize("bicep_curl")   → "Bicep Curl"
 *   capitalize("overhead press") → "Overhead Press"
 *
 * @param  {string} str
 * @returns {string}
 */
function capitalize(str) {
  if (!str) return '';
  return str
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

// ── Date utilities ────────────────────────────────────────────────

/**
 * formatDate
 * Format a Date object for display.
 *
 * @param  {Date}   date
 * @returns {string}  e.g. "Monday, 8 May 2026"
 */
function formatDate(date) {
  return (date || new Date()).toLocaleDateString('en-IN', {
    weekday: 'long',
    month:   'long',
    day:     'numeric',
  });
}

// ── Numeric utilities ─────────────────────────────────────────────

/**
 * clamp
 * Restrict a number to [min, max].
 *
 * @param  {number} val
 * @param  {number} min
 * @param  {number} max
 * @returns {number}
 */
function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}
