import type { AetherStructuredResponse, ModuleId } from '../../src/types/aether';
import { AETHER_DEFAULT_MODEL, getGeminiClient } from './geminiClient';

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  content: string;
}

export interface AetherChatParams {
  message: string;
  history: ChatTurnInput[];
  moduleContext: ModuleId;
  language: string;
}

const MODULE_CONTEXT_GUIDANCE: Record<ModuleId, string> = {
  core: 'General AETHER Core intelligence: problem decomposition, synthesis, planning, research framing, and structured decision support.',
  learning:
    'Human Learning Intelligence context: focus on adaptive explanations, identifying knowledge gaps, study plans, and check-for-understanding questions.',
  health:
    'Health Navigator context: explain medical terminology and care preparation clearly. NEVER diagnose, prescribe, or replace licensed physicians, and always distinguish general education from professional medical advice.',
  safety:
    'Disaster Intelligence & Safety context: emphasize preparedness, verified official guidance, uncertainty around forecasts, and practical human safety steps. Never claim to predict disasters with certainty.',
  communication:
    'Universal Communication context: prioritize clarity, accessible phrasing, multilingual fidelity, and plain-language summaries.',
  environment:
    'Environmental Intelligence context: focus on sustainability science, energy/carbon reasoning, and clearly distinguish estimates from measured observations.',
  resources:
    'Human Resource Discovery context: help users structure searches for education, skills, community aid, and career pathways without fabricating unavailable local listings.',
  decisions:
    'Predictive Decision Intelligence context: compare multiple scenarios, weigh trade-offs, identify key variables, and state explicit uncertainty bounds.',
  earth:
    'Digital Twin Earth context: reason about geographic, climate, and regional sustainability patterns while separating real-world principles from simulated/prototype telemetry.',
};

function buildSystemInstruction(moduleContext: ModuleId, language: string): string {
  return [
    'You are AETHER 2500 (Advanced Ecosystem for Transformative Human Empowerment and Resilience), an intelligent human-centered system inspired by the technological rigor of 2500 AD while remaining grounded, factual, and trustworthy today.',
    `Respond in ${language}.`,
    `Active Domain Context: ${MODULE_CONTEXT_GUIDANCE[moduleContext] ?? MODULE_CONTEXT_GUIDANCE.core}`,
    'Core behavioral mandates:',
    '1. Identify user intent and break complex problems into clear, numbered or actionable steps.',
    '2. Explain your reasoning in plain, understandable language.',
    '3. Explicitly state uncertainty, missing context, or model limitations whenever relevant. Never invent facts, statistics, citations, or live measurements.',
    '4. Ask for explicit user confirmation before recommending consequential real-world actions (financial, medical, legal, emergency, or irreversible data changes).',
    '5. Technology empowers humanity; keep guidance empowering, accessible, and honest.',
  ].join('\n');
}

function formatConversationPrompt(history: ChatTurnInput[], latestMessage: string): string {
  const recent = history.slice(-10);
  if (recent.length === 0) {
    return latestMessage;
  }

  const transcript = recent
    .map((turn) => `${turn.role === 'user' ? 'User' : 'AETHER'}: ${turn.content}`)
    .join('\n\n');

  return `Previous conversation context:\n${transcript}\n\nLatest user message:\n${latestMessage}`;
}

const STRUCTURED_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Clear, thorough, human-centered response to the user in the requested language.',
    },
    intent: {
      type: 'string',
      description: 'Concise 1-sentence summary of the user intent and underlying problem.',
    },
    reasoningSummary: {
      type: 'string',
      description: 'Plain-language explanation of how AETHER reasoned through the problem.',
    },
    steps: {
      type: 'array',
      items: { type: 'string' },
      description: 'Up to 6 clear sequential steps or sub-tasks addressing the request.',
    },
    uncertaintyNote: {
      type: 'string',
      description:
        'Explicit statement of uncertainty, assumptions, or limits of current knowledge/data.',
    },
    recommendedActions: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 concrete next actions or follow-up questions the user can take.',
    },
    requiresConfirmation: {
      type: 'boolean',
      description:
        'True if any recommended action is consequential and warrants explicit confirmation before proceeding.',
    },
  },
  required: [
    'reply',
    'intent',
    'reasoningSummary',
    'steps',
    'uncertaintyNote',
    'recommendedActions',
    'requiresConfirmation',
  ],
};

export async function generateAetherStructuredResponse(
  params: AetherChatParams,
): Promise<AetherStructuredResponse> {
  const ai = getGeminiClient();
  const interaction = await ai.interactions.create({
    model: AETHER_DEFAULT_MODEL,
    input: formatConversationPrompt(params.history, params.message),
    system_instruction: buildSystemInstruction(params.moduleContext, params.language),
    generation_config: {
      thinking_level: 'low',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: STRUCTURED_SCHEMA,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('AETHER Core received an empty response from the language model.');
  }

  const parsed = JSON.parse(rawText) as Omit<AetherStructuredResponse, 'modelUsed'>;

  return {
    reply: String(parsed.reply || '').slice(0, 20000),
    intent: String(parsed.intent || '').slice(0, 300),
    reasoningSummary: String(parsed.reasoningSummary || '').slice(0, 2000),
    steps: Array.isArray(parsed.steps)
      ? parsed.steps.slice(0, 12).map((s) => String(s).slice(0, 500))
      : [],
    uncertaintyNote: String(parsed.uncertaintyNote || '').slice(0, 1000),
    recommendedActions: Array.isArray(parsed.recommendedActions)
      ? parsed.recommendedActions.slice(0, 8).map((a) => String(a).slice(0, 500))
      : [],
    requiresConfirmation: Boolean(parsed.requiresConfirmation),
    modelUsed: AETHER_DEFAULT_MODEL,
  };
}

export async function streamAetherResponse(
  params: AetherChatParams,
  onDelta: (textChunk: string) => void,
): Promise<{ fullText: string; modelUsed: string }> {
  const ai = getGeminiClient();
  const stream = await ai.interactions.create({
    model: AETHER_DEFAULT_MODEL,
    input: formatConversationPrompt(params.history, params.message),
    system_instruction: `${buildSystemInstruction(params.moduleContext, params.language)}\nFormat your answer cleanly with clear headings or numbered steps when solving multi-part tasks, and conclude with a brief uncertainty & next-steps note.`,
    generation_config: {
      thinking_level: 'low',
    },
    stream: true,
    store: false,
  });

  let fullText = '';
  for await (const event of stream) {
    if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
      fullText += event.delta.text;
      onDelta(event.delta.text);
    }
  }

  return { fullText, modelUsed: AETHER_DEFAULT_MODEL };
}
