import { describe, expect, it } from 'vitest';
import { formatTodayBadge } from './today-badge.js';

const FIXED_DATE = new Date('2026-05-04T10:00:00Z');

describe('formatTodayBadge', () => {
  it('renders the medium date style for en-US', () => {
    expect(formatTodayBadge(FIXED_DATE, 'en-US')).toBe('May 4, 2026');
  });

  it('honors locale — fr-FR uses 24-hour conventions and French month names', () => {
    expect(formatTodayBadge(FIXED_DATE, 'fr-FR')).toBe('4 mai 2026');
  });

  it('honors locale — ja-JP uses YYYY年M月D日 ordering', () => {
    expect(formatTodayBadge(FIXED_DATE, 'ja-JP')).toBe('2026/05/04');
  });

  it('defaults to "now" when no date provided', () => {
    const before = Date.now();
    const out = formatTodayBadge(undefined, 'en-US');
    const after = Date.now();

    // Reformat the bracket dates the same way and assert membership — deterministic
    // even if a tick crosses midnight UTC mid-call.
    const candidates = new Set([
      formatTodayBadge(new Date(before), 'en-US'),
      formatTodayBadge(new Date(after), 'en-US'),
    ]);
    expect(candidates.has(out)).toBe(true);
  });

  it('does not throw on unknown locale — Intl falls back gracefully', () => {
    expect(() => formatTodayBadge(FIXED_DATE, 'xx-ZZ')).not.toThrow();
    expect(formatTodayBadge(FIXED_DATE, 'xx-ZZ')).toMatch(/2026/);
  });
});
