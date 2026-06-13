export const AI_CHAT_INTENT_EVENT = 'hhk-ai-chat-intent';

export type AIChatMode = 'chat' | 'explain_lesson' | 'explain_question' | 'generate_practice';

export interface AIChatIntentDetail {
  tab?: 'system' | 'ai';
  prompt?: string;
  autoSend?: boolean;
  mode?: AIChatMode;
}

export function openAIChatIntent(detail: AIChatIntentDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<AIChatIntentDetail>(AI_CHAT_INTENT_EVENT, { detail }));
}
