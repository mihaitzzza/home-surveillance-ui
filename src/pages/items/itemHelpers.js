export function getCamerasPath() {
  return "/cameras";
}

export function getCameraPath(cameraName) {
  return `/cameras/${encodeURIComponent(cameraName)}`;
}

export function getCameraDayPath(cameraName, day) {
  return `${getCameraPath(cameraName)}/days/${encodeURIComponent(day)}`;
}

export function formatBytes(sizeInBytes) {
  if (!Number.isFinite(sizeInBytes) || sizeInBytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  let unitIndex = 0;
  let value = sizeInBytes;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  const fractionDigits = value >= 10 || unitIndex === 0 ? 0 : 1;

  return `${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: 0,
  }).format(value)} ${units[unitIndex]}`;
}

export function formatDateRange(oldestDay, newestDay) {
  if (!oldestDay && !newestDay) {
    return "No recordings yet";
  }

  if (!oldestDay || !newestDay || oldestDay === newestDay) {
    return oldestDay ?? newestDay;
  }

  return `${oldestDay} - ${newestDay}`;
}

export function formatCapturedAt(capturedAt) {
  if (!capturedAt) {
    return "Unknown capture time";
  }

  const parsedDate = new Date(capturedAt);
  return parsedDate.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
