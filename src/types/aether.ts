export type ModuleId =
  | 'core'
  | 'learning'
  | 'health'
  | 'safety'
  | 'communication'
  | 'environment'
  | 'resources'
  | 'decisions'
  | 'earth';

export type ThemeMode = 'dark' | 'light';

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  preferredLanguage: string;
  theme: ThemeMode;
  reducedMotion: boolean;
  memoryRetentionConsent: boolean;
  dataProcessingConsent: boolean;
  consentUpdatedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Conversation {
  id: string;
  ownerId: string;
  title: string;
  moduleContext: ModuleId;
  language: string;
  messageCount: number;
  lastMessagePreview: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  ownerId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  intent?: string;
  reasoningSummary?: string;
  steps?: string[];
  uncertaintyNote?: string;
  recommendedActions?: string[];
  requiresConfirmation?: boolean;
  modelUsed?: string;
  createdAt?: unknown;
}

export interface ActivityEvent {
  id: string;
  ownerId: string;
  category: 'conversation' | 'privacy' | 'export' | 'system';
  action: string;
  detail: string;
  createdAt?: unknown;
}

export interface AetherStructuredResponse {
  reply: string;
  intent: string;
  reasoningSummary: string;
  steps: string[];
  uncertaintyNote: string;
  recommendedActions: string[];
  requiresConfirmation: boolean;
  modelUsed: string;
}

export interface SystemHealthStatus {
  status: 'ok' | 'degraded';
  geminiConfigured: boolean;
  model: string;
  stage: number;
  timestamp: string;
  modules: Record<ModuleId, 'live' | 'planned'>;
}

export interface ModuleBlueprint {
  id: ModuleId;
  name: string;
  subtitle: string;
  stage: string;
  status: 'live' | 'planned';
  summary: string;
  capabilities: string[];
  mlArchitecture: {
    problemDefinition: string;
    datasetAndInputs: string;
    modelApproach: string;
    evaluationMetrics: string;
    limitations: string;
  };
  samplePrompt: string;
}
