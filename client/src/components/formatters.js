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
  const diffMinutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m ago` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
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
  if (rootCause === 'Not caused by a deploy') return rootCause;
  const match = (suspects || []).find(
    (s) => s.deploymentId === rootCause || s.serviceName === rootCause
  );
  if (match) {
    return `${match.serviceName} · ${match.version}`;
  }
  return rootCause;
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
