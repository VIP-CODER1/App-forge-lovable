import { TodayBadge } from '../components/today-badge';

export default function HomePage() {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>app-forge</h1>
      <p>Platform UI scaffold — Milestone 1 starts here.</p>
      <p>
        <TodayBadge />
      </p>
    </main>
  );
}
