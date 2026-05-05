import { google } from '@ai-sdk/google';
import { openai } from '@ai-sdk/openai';
import { auth } from '@clerk/nextjs/server';
import { type LanguageModel, streamText } from 'ai';

// Stub agent — calls an LLM via the Vercel AI SDK and streams a planning-style
// response. NOT the real LangGraph agent (M5 work). Provider is auto-detected
// from env: Google AI Studio if GOOGLE_GENERATIVE_AI_API_KEY is set, else
// OpenAI. Per ADR-0002 the agent code only depends on Vercel AI SDK
// abstractions; swapping providers is a config change.
const SYSTEM_PROMPT = `You are app-forge's stub planning agent. The user has submitted a one-line prompt describing an app they want to build.

Respond in clear markdown, in this exact order:

1. **What this app does** — 1–2 sentence summary.
2. **Data model** — list the Supabase tables you'd create with their columns. Skip if the app is purely client-side.
3. **UI** — list the React routes/screens, one per line.
4. **Starter file** — a single \`App.tsx\` (Vite + React + TypeScript) the agent would write first. Wrap in a \`\`\`tsx fenced code block.
5. **Next iteration** — one short paragraph naming what the next agent loop iteration would add.

Keep the whole response under 600 words. This is a planning sketch, not a full implementation. The real agent loop (plan → generate → run → verify → fix) ships in milestone 5.`;

function pickModel():
  | { model: LanguageModel; providerName: string }
  | { model: null; missingHint: string } {
  if (
    process.env.GOOGLE_GENERATIVE_AI_API_KEY !== undefined &&
    process.env.GOOGLE_GENERATIVE_AI_API_KEY.length > 0
  ) {
    // gemini-flash-lite-latest — smallest Flash variant, the model line most
    // likely to have non-zero free-tier quota across regions. If your account
    // has billing enabled, swap to `gemini-2.5-flash` for better quality.
    return {
      model: google('gemini-flash-lite-latest'),
      providerName: 'google',
    };
  }
  if (
    process.env.OPENAI_API_KEY !== undefined &&
    process.env.OPENAI_API_KEY.length > 0
  ) {
    return { model: openai('gpt-4o-mini'), providerName: 'openai' };
  }
  return {
    model: null,
    missingHint:
      'Set either GOOGLE_GENERATIVE_AI_API_KEY (Google AI Studio) or OPENAI_API_KEY (OpenAI) in apps/web/.env.local, then restart pnpm dev.',
  };
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (userId === null) {
    return new Response('Unauthorized', { status: 401 });
  }

  const picked = pickModel();
  if (picked.model === null) {
    return new Response(
      `Server has no LLM configured. ${picked.missingHint}`,
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response('Invalid JSON body', { status: 400 });
  }

  const promptValue =
    body !== null && typeof body === 'object' && 'prompt' in body
      ? (body as { prompt: unknown }).prompt
      : undefined;
  const prompt = typeof promptValue === 'string' ? promptValue.trim() : '';

  if (prompt.length === 0) {
    return new Response('Empty prompt', { status: 400 });
  }
  if (prompt.length > 1000) {
    return new Response('Prompt too long (max 1000 chars)', { status: 400 });
  }

  const result = streamText({
    model: picked.model,
    system: SYSTEM_PROMPT,
    prompt,
    maxOutputTokens: 800,
    onError: ({ error }) => {
      console.error('[/api/chat] streamText error:', error);
    },
  });

  return result.toTextStreamResponse({
    headers: {
      'x-app-forge-llm-provider': picked.providerName,
      // Disable buffering by reverse proxies so chunks reach the client live.
      'x-accel-buffering': 'no',
    },
  });
}
