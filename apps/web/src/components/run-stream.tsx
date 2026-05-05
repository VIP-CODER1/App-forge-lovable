'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

type StageStatus = 'pending' | 'active' | 'done' | 'error';

interface Stage {
  id: string;
  title: string;
  /** Right-of-title hint. Short — one line. */
  hint: string;
  status: StageStatus;
  /** Optional expanded body shown below the title. */
  content?: ReactNode;
}

export function RunStream({ prompt }: { prompt: string }) {
  const [output, setOutput] = useState('');
  const [planningStatus, setPlanningStatus] = useState<StageStatus>('active');
  const [errorMsg, setErrorMsg] = useState('');
  const [provider, setProvider] = useState<string>('');
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const controller = new AbortController();

    void (async () => {
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt }),
          signal: controller.signal,
        });

        const detected = res.headers.get('x-app-forge-llm-provider');
        if (detected !== null) setProvider(detected);

        if (!res.ok) {
          const text = await res.text();
          setPlanningStatus('error');
          setErrorMsg(text.length > 0 ? text : `HTTP ${String(res.status)}`);
          return;
        }

        const reader = res.body?.getReader();
        if (reader === undefined) {
          setPlanningStatus('error');
          setErrorMsg('Response had no body to stream');
          return;
        }

        const decoder = new TextDecoder();
        let received = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          received += value.byteLength;
          setOutput((prev) => prev + decoder.decode(value, { stream: true }));
        }
        if (received === 0) {
          setPlanningStatus('error');
          setErrorMsg(
            'Server closed the stream with no output. Check the pnpm dev terminal — the LLM provider likely rejected the call (bad key, quota exhausted, or model unavailable).',
          );
          return;
        }
        setPlanningStatus('done');
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setPlanningStatus('error');
        setErrorMsg(err instanceof Error ? err.message : String(err));
      }
    })();

    return () => controller.abort();
  }, [prompt]);

  const planningHint =
    planningStatus === 'active'
      ? `Streaming from ${provider !== '' ? provider : 'LLM'} · Vercel AI SDK`
      : planningStatus === 'done'
        ? `Plan ready · ${provider !== '' ? provider : 'LLM'}`
        : planningStatus === 'error'
          ? 'Failed'
          : 'Pending';

  const stages: Stage[] = [
    {
      id: 'prompt',
      title: 'User Prompt',
      hint: 'Captured',
      status: 'done',
      content: (
        <p className="rounded-md border border-border bg-bg/40 px-3 py-2 text-sm text-fg">
          “{prompt}”
        </p>
      ),
    },
    {
      id: 'planning',
      title: 'AI Planning',
      hint: planningHint,
      status: planningStatus,
      content: (
        <PlanningContent
          status={planningStatus}
          output={output}
          errorMsg={errorMsg}
        />
      ),
    },
    {
      id: 'codegen',
      title: 'Code Generation',
      hint: 'Milestone 5 — agent emits typed `write_file` actions',
      status: 'pending',
    },
    {
      id: 'files',
      title: 'Project Files Created',
      hint: 'Milestone 5 — Action Runner applies actions to a scaffold clone',
      status: 'pending',
    },
    {
      id: 'sandbox',
      title: 'Run in Sandbox',
      hint: 'Milestone 5 — WebContainer or remote sandbox runs `pnpm install && pnpm dev`',
      status: 'pending',
    },
    {
      id: 'preview',
      title: 'Live Preview Link',
      hint: 'Milestone 5 — sandbox preview URL appears here',
      status: 'pending',
    },
    {
      id: 'deploy',
      title: 'Deploy → Public Website',
      hint: 'Milestone 3 — Vercel Deploy API creates a per-app project and returns a public URL',
      status: 'pending',
    },
  ];

  return (
    <section
      aria-label="Build pipeline"
      className="mt-6 rounded-xl border border-border bg-surface p-5"
    >
      <ol className="m-0 list-none space-y-0 p-0">
        {stages.map((stage, i) => (
          <StageRow
            key={stage.id}
            stage={stage}
            isLast={i === stages.length - 1}
          />
        ))}
      </ol>
      <p className="mt-5 text-xs text-muted">
        Stages 1–2 are real (LLM via Vercel AI SDK). Stages 3–7 are placeholders
        — they light up as the corresponding milestone ships.
      </p>
    </section>
  );
}

function StageRow({ stage, isLast }: { stage: Stage; isLast: boolean }) {
  return (
    <li className="flex gap-4">
      <div className="flex flex-col items-center">
        <StageIcon status={stage.status} />
        {!isLast && (
          <div
            className={`mt-1 w-px flex-1 ${
              stage.status === 'done' ? 'bg-emerald-400/40' : 'bg-border'
            }`}
          />
        )}
      </div>
      <div className={`flex-1 ${isLast ? 'pb-0' : 'pb-6'} pt-0.5`}>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className={titleClass(stage.status)}>{stage.title}</h3>
          <span className="text-xs text-muted">{stage.hint}</span>
        </div>
        {stage.content !== undefined && (
          <div className="mt-2">{stage.content}</div>
        )}
      </div>
    </li>
  );
}

function StageIcon({ status }: { status: StageStatus }) {
  const base =
    'grid h-6 w-6 place-items-center rounded-full border text-[11px]';
  if (status === 'done') {
    return (
      <span
        className={`${base} border-emerald-400/60 bg-emerald-400/15 text-emerald-300`}
        aria-label="Done"
      >
        <CheckIcon />
      </span>
    );
  }
  if (status === 'active') {
    return (
      <span
        className={`${base} animate-pulse border-amber-400/70 bg-amber-400/15 text-amber-300`}
        aria-label="In progress"
      >
        <DotIcon />
      </span>
    );
  }
  if (status === 'error') {
    return (
      <span
        className={`${base} border-red-400/60 bg-red-400/15 text-red-300`}
        aria-label="Failed"
      >
        <XIcon />
      </span>
    );
  }
  return (
    <span
      className={`${base} border-dashed border-border bg-transparent text-muted`}
      aria-label="Pending"
    >
      <DotIcon />
    </span>
  );
}

function titleClass(status: StageStatus): string {
  const base = 'text-sm font-semibold';
  switch (status) {
    case 'done':
      return `${base} text-fg`;
    case 'active':
      return `${base} text-fg`;
    case 'error':
      return `${base} text-red-300`;
    case 'pending':
      return `${base} text-muted`;
  }
}

function CheckIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}

function DotIcon() {
  return (
    <svg
      width="6"
      height="6"
      viewBox="0 0 6 6"
      aria-hidden="true"
      className="fill-current"
    >
      <circle cx="3" cy="3" r="3" />
    </svg>
  );
}

function PlanningContent({
  status,
  output,
  errorMsg,
}: {
  status: StageStatus;
  output: string;
  errorMsg: string;
}) {
  if (status === 'error') {
    return (
      <div className="rounded-md border border-red-400/40 bg-red-400/5 px-3 py-2 text-sm text-red-300">
        <p className="font-medium">Error</p>
        <p className="mt-1 whitespace-pre-wrap text-red-200">{errorMsg}</p>
      </div>
    );
  }
  if (output.length === 0) {
    return (
      <p className="font-mono text-sm text-muted">Thinking…</p>
    );
  }
  return (
    <div className="max-h-[60vh] overflow-auto rounded-lg border border-border bg-bg/60 px-5 py-3">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {output}
      </ReactMarkdown>
    </div>
  );
}

const markdownComponents: Components = {
  h1: ({ ...props }) => (
    <h1 className="mb-3 mt-5 text-2xl font-semibold text-fg" {...props} />
  ),
  h2: ({ ...props }) => (
    <h2 className="mb-2 mt-5 text-xl font-semibold text-fg" {...props} />
  ),
  h3: ({ ...props }) => (
    <h3 className="mb-2 mt-4 text-lg font-semibold text-fg" {...props} />
  ),
  p: ({ ...props }) => (
    <p className="my-3 leading-relaxed text-fg" {...props} />
  ),
  ul: ({ ...props }) => (
    <ul className="my-3 ml-6 list-disc space-y-1 text-fg" {...props} />
  ),
  ol: ({ ...props }) => (
    <ol className="my-3 ml-6 list-decimal space-y-1 text-fg" {...props} />
  ),
  li: ({ ...props }) => (
    <li className="leading-relaxed text-fg" {...props} />
  ),
  strong: ({ ...props }) => (
    <strong className="font-semibold text-fg" {...props} />
  ),
  em: ({ ...props }) => <em className="italic text-fg" {...props} />,
  a: ({ ...props }) => (
    <a
      className="text-accent underline underline-offset-2 hover:text-accent-hover"
      target="_blank"
      rel="noreferrer noopener"
      {...props}
    />
  ),
  blockquote: ({ ...props }) => (
    <blockquote
      className="my-3 border-l-2 border-border pl-4 italic text-muted"
      {...props}
    />
  ),
  hr: () => <hr className="my-6 border-border" />,
  pre: ({ ...props }) => (
    <pre
      className="my-4 overflow-x-auto rounded-lg border border-border bg-black/40 p-4 font-mono text-sm leading-relaxed text-fg"
      {...props}
    />
  ),
  code: ({ className, children, ...props }) => {
    const isFenced = className?.startsWith('language-') === true;
    if (isFenced) {
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }
    return (
      <code
        className="rounded bg-bg/70 px-1.5 py-0.5 font-mono text-[0.85em] text-accent"
        {...props}
      >
        {children}
      </code>
    );
  },
  table: ({ ...props }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm text-fg" {...props} />
    </div>
  ),
  th: ({ ...props }) => (
    <th
      className="border border-border bg-surface px-3 py-2 text-left font-semibold"
      {...props}
    />
  ),
  td: ({ ...props }) => (
    <td className="border border-border px-3 py-2" {...props} />
  ),
};
