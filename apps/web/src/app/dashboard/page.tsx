import { RunStream } from '../../components/run-stream';

type SearchParams = Promise<{ prompt?: string | string[] }>;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const raw = params.prompt;
  const prompt = Array.isArray(raw) ? raw[0] : raw;
  const trimmed = prompt?.trim() ?? '';

  return (
    <>
      <h1 className="text-3xl font-semibold text-fg">Dashboard</h1>

      {trimmed.length > 0 ? (
        <RunStream prompt={trimmed} />
      ) : (
        <p className="mt-2 text-muted">
          Your apps will appear here. Empty for now — milestone 5 lights this
          up.
        </p>
      )}
    </>
  );
}
