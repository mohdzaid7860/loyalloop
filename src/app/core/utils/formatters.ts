export function getInitials(name: string | null | undefined): string {
  if (!name) {
    return 'LL';
  }
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'LL';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatRelativeTime(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return 'Never';
  }
  const date = new Date(isoDate);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) {
    return 'Just now';
  }
  if (diffSec < 3600) {
    const m = Math.floor(diffSec / 60);
    return `${m}m ago`;
  }
  if (diffSec < 86400) {
    const h = Math.floor(diffSec / 3600);
    return `${h}h ago`;
  }
  if (diffSec < 604800) {
    const d = Math.floor(diffSec / 86400);
    return `${d}d ago`;
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '—';
  }
  return new Date(isoDate).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '—';
  }
  return new Date(isoDate).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function maskMobile(mobile: string | null | undefined): string {
  if (!mobile) {
    return '—';
  }
  const clean = mobile.trim();
  if (clean.length <= 4) {
    return clean;
  }
  return clean.slice(0, -4).replace(/[0-9]/g, '•') + clean.slice(-4);
}
