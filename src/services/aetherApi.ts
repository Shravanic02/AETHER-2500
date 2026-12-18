import type {
  AetherStructuredResponse,
  ModuleId,
  SystemHealthStatus,
} from '../types/aether';

export interface AetherRequestPayload {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  moduleContext: ModuleId;
  language: string;
}

export async function fetchSystemHealth(): Promise<SystemHealthStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status}).`);
  }
  return (await res.json()) as SystemHealthStatus;
}

export async function sendAetherStructuredChat(
  payload: AetherRequestPayload,
): Promise<AetherStructuredResponse> {
  const res = await fetch('/api/aether/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as AetherStructuredResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `AETHER Core error (${res.status}).`);
  }
  return data;
}

export async function streamAetherChat(
  payload: AetherRequestPayload,
  onDelta: (chunk: string) => void,
  signal?: AbortSignal,
): Promise<{ fullText: string; modelUsed: string }> {
  const res = await fetch('/api/aether/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let errMsg = `AETHER Core stream error (${res.status}).`;
    try {
      const errBody = (await res.json()) as { error?: string };
      if (errBody.error) errMsg = errBody.error;
    } catch {
      // ignore parse failure
    }
    throw new Error(errMsg);
  }

  if (!res.body) {
    throw new Error('Streaming response body unavailable.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';
  let modelUsed = 'gemini-4-hydrogen';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n\n');
    buffer = lines.pop() ?? '';

    for (const block of lines) {
      const trimmed = block.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;

      const parsed = JSON.parse(jsonStr) as {
        type: 'delta' | 'done' | 'error';
        text?: string;
        fullText?: string;
        modelUsed?: string;
        error?: string;
      };

      if (parsed.type === 'error') {
        throw new Error(parsed.error || 'Streaming error occurred.');
      }
      if (parsed.type === 'delta' && parsed.text) {
        fullText += parsed.text;
        onDelta(parsed.text);
      }
      if (parsed.type === 'done') {
        if (parsed.fullText) fullText = parsed.fullText;
        if (parsed.modelUsed) modelUsed = parsed.modelUsed;
      }
    }
  }

  return { fullText, modelUsed };
}
