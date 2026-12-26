export function normalizeDomain(input: string): string {
  try {
    let value = input.trim().toLowerCase();
    if (!value) return '';

    if (!/^https?:\/\//i.test(value)) {
      value = `https://${value}`;
    }

    const hostname = new URL(value).hostname.replace(/\.$/, '');
    return hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function isValidDomain(domain: string): boolean {
  if (!domain) return false;
  if (domain === 'localhost') return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) return true;

  const parts = domain.split('.');
  if (parts.length < 2) return false;

  const tld = parts[parts.length - 1];
  return Boolean(tld && tld.length >= 2 && parts.every((part) => part.length > 0));
}

export function hostMatchesBlockedDomain(hostname: string, blockedDomain: string): boolean {
  const host = normalizeDomain(hostname);
  const blocked = normalizeDomain(blockedDomain);
  if (!host || !blocked) return false;
  return host === blocked || host.endsWith(`.${blocked}`);
}

export function todayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0 && minutes === 0) return `${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  if (seconds > 0) return `${seconds}s`;
  return '0m';
}

export function truncateLabel(value: string, max = 14): string {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(1, max - 1))}…`;
}
