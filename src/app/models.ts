export const DEEPSEEK_MODELS = [
  {
    id: 'deepseek-v4-flash',
    label: 'V4 Flash',
    hint: '更快更省',
  },
  {
    id: 'deepseek-v4-pro',
    label: 'V4 Pro',
    hint: '质量更高',
  },
] as const;

export type DeepseekModelId = (typeof DEEPSEEK_MODELS)[number]['id'];

export function resolveDeepseekModel(
  raw?: string | null,
  fallback: string = 'deepseek-v4-flash',
): DeepseekModelId {
  const allowed = DEEPSEEK_MODELS.map((m) => m.id) as string[];
  if (raw && allowed.includes(raw)) return raw as DeepseekModelId;
  if (allowed.includes(fallback)) return fallback as DeepseekModelId;
  return 'deepseek-v4-flash';
}
