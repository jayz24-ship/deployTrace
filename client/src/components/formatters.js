export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeAgo(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  if (Math.abs(diffMs) < 60000) return 'just now';

  const isFuture = diffMs < 0;
  const totalMinutes = Math.round(Math.abs(diffMs) / 60000);
  let span;
  if (totalMinutes < 60) {
    span = `${totalMinutes}m`;
  } else {
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (hours < 24) {
      span = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    } else {
      const days = Math.floor(hours / 24);
      span = `${days}d`;
    }
  }

  return isFuture ? `in ${span}` : `${span} ago`;
}

export function formatMinutesBefore(deployedAt, startedAt) {
  const deployedMs = new Date(deployedAt).getTime();
  const startedMs = new Date(startedAt).getTime();
  if (Number.isNaN(deployedMs) || Number.isNaN(startedMs)) return '—';
  const totalMinutes = Math.max(0, Math.round((startedMs - deployedMs) / 60000));
  if (totalMinutes < 60) return `${totalMinutes}m before incident`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}m before incident` : `${hours}h before incident`;
}

export function toLocalDateTimeInputValue(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function resolveRootCauseLabel(rootCause, suspects = []) {
  if (!rootCause) return null;
  const normalized = typeof rootCause === 'string' ? rootCause.trim() : String(rootCause);
  if (!normalized) return null;
  if (normalized === 'Not caused by a deploy') return normalized;
  const match = (suspects || []).find(
    (s) => s.deploymentId === normalized || s.serviceName === normalized
  );
  if (match) {
    return `${match.serviceName} · ${match.version}`;
  }
  if (/^[a-f\d]{24}$/i.test(normalized)) {
    return 'Confirmed deployment';
  }
  return normalized;
}

export function getServiceDisplayName(serviceRef, serviceLookup = null) {
  if (!serviceRef) return 'Unknown service';
  if (typeof serviceRef === 'object' && serviceRef.name) {
    return serviceRef.name;
  }
  const id = typeof serviceRef === 'object' && serviceRef._id ? serviceRef._id : String(serviceRef);
  if (serviceLookup && serviceLookup.get(id)) {
    return serviceLookup.get(id).name;
  }
  return id;
}

export function formatApiError(err) {
  if (!err) return 'Something went wrong';
  if (Array.isArray(err.details) && err.details.length > 0) {
    const items = err.details
      .map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
      .filter(Boolean);
    if (items.length > 0) {
      return `${err.message}: ${items.join(' · ')}`;
    }
  }
  return err.message || 'Request failed';
}
