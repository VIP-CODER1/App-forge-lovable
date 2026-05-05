'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type KeyboardEvent } from 'react';

const EXAMPLES = [
  { emoji: '📺', label: 'Build a Netflix clone' },
  { emoji: '🧱', label: 'Build an admin dashboard' },
  { emoji: '📋', label: 'Build a kanban board' },
  { emoji: '📁', label: 'Build a file manager' },
  { emoji: '📹', label: 'Build a YouTube clone' },
  { emoji: '🛒', label: 'Build a store page' },
  { emoji: '🏡', label: 'Build an Airbnb clone' },
  { emoji: '🎵', label: 'Build a Spotify clone' },
];

export function PromptComposer({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [prompt, setPrompt] = useState('');

  function submit(value: string) {
    const trimmed = value.trim();
    if (trimmed.length === 0) return;
    const target = signedIn
      ? `/dashboard?prompt=${encodeURIComponent(trimmed)}`
      : `/sign-in?redirect_url=${encodeURIComponent(`/dashboard?prompt=${trimmed}`)}`;
    router.push(target);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submit(prompt);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      submit(prompt);
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <form
        onSubmit={onSubmit}
        className="w-full rounded-2xl border border-border bg-surface/70 p-4 shadow-2xl backdrop-blur"
      >
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="What would you like to build?"
          rows={3}
          className="w-full resize-none bg-transparent text-base text-fg placeholder:text-muted focus:outline-none"
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="rounded-md border border-border bg-bg/60 px-2 py-1 text-xs text-muted">
            <kbd className="font-sans">⌘ Enter</kbd> to submit
          </span>
          <button
            type="submit"
            aria-label="Submit prompt"
            className="grid h-9 w-9 place-items-center rounded-full bg-fg/10 text-fg transition hover:bg-fg/20 disabled:opacity-40"
            disabled={prompt.trim().length === 0}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="12" y1="19" x2="12" y2="5" />
              <polyline points="5 12 12 5 19 12" />
            </svg>
          </button>
        </div>
      </form>

      <ul className="flex flex-wrap justify-center gap-2">
        {EXAMPLES.map((ex) => (
          <li key={ex.label}>
            <button
              type="button"
              onClick={() => submit(ex.label)}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface/60 px-3 py-2 text-sm text-fg/90 transition hover:border-fg/30 hover:bg-surface"
            >
              <span aria-hidden="true">{ex.emoji}</span>
              <span>{ex.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
