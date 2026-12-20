export function normalizeApiBaseUrl(rawValue = '/api') {
  const cleaned = String(rawValue || '/api').trim().replace(/\/+$/, '') || '/api';
  if (/^https?:\/\//i.test(cleaned) && !/\/api(?:\/v\d+)?$/i.test(cleaned)) {
    return `${cleaned}/api`;
  }
  return cleaned;
}

export function extractApiOrigin(apiBaseUrl) {
  if (apiBaseUrl.startsWith('http://') || apiBaseUrl.startsWith('https://')) {
    try {
      return new URL(apiBaseUrl).origin;
    } catch {
      return '';
    }
  }
  return '';
}
