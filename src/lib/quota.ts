const PRO_KEY = 'wy_pro';
const QUOTA_KEY = 'wy_quota';
const FREE_DAILY = 1;

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function isPro(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(PRO_KEY) === '1';
}

export function activatePro() {
  window.localStorage.setItem(PRO_KEY, '1');
}

export function deactivatePro() {
  window.localStorage.removeItem(PRO_KEY);
}

export function getQuotaStatus(): {
  isPro: boolean;
  used: number;
  limit: number;
  remaining: number;
} {
  const pro = isPro();
  if (typeof window === 'undefined') {
    return { isPro: false, used: 0, limit: FREE_DAILY, remaining: FREE_DAILY };
  }

  const raw = window.localStorage.getItem(QUOTA_KEY);
  let used = 0;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { date?: string; count?: number };
      if (parsed.date === today()) used = parsed.count || 0;
    } catch {
      used = 0;
    }
  }

  if (pro) {
    return { isPro: true, used, limit: Infinity, remaining: Infinity };
  }

  return {
    isPro: false,
    used,
    limit: FREE_DAILY,
    remaining: Math.max(0, FREE_DAILY - used),
  };
}

/** Returns false if free user has no remaining quota */
export function consumeQuota(): boolean {
  const status = getQuotaStatus();
  if (status.isPro) return true;
  if (status.remaining <= 0) return false;

  window.localStorage.setItem(
    QUOTA_KEY,
    JSON.stringify({ date: today(), count: status.used + 1 }),
  );
  return true;
}
