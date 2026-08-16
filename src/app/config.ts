import { resolveDeepseekModel } from './models';

export const deepseekApiKey = process.env.DEEPSEEK_API_KEY;
export const deepseekBaseUrl =
  process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
export const deepseekModel =
  process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash';

export function getDefaultDeepseekModel() {
  return resolveDeepseekModel(deepseekModel);
}

export {
  DEEPSEEK_MODELS,
  resolveDeepseekModel,
  type DeepseekModelId,
} from './models';
