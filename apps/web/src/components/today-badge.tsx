import type { ReactElement } from 'react';

/**
 * Pure formatter — exported for test isolation. Defaults to `medium` date
 * style ("May 4, 2026") which matches the dashboard density target.
 */
export function formatTodayBadge(now: Date = new Date(), locale?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(now);
}

interface TodayBadgeProps {
  /** BCP-47 locale tag (e.g. `'en-US'`, `'fr-FR'`). Falls back to runtime default. */
  locale?: string;
  /** Override "now" — primarily for stable snapshot tests / Storybook. */
  now?: Date;
}

export function TodayBadge({ locale, now }: TodayBadgeProps = {}): ReactElement {
  const today = formatTodayBadge(now, locale);
  return (
    <span aria-label={`Today is ${today}`} data-testid="today-badge">
      {today}
    </span>
  );
}
