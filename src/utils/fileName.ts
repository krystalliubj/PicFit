function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function buildPptFileName(): string {
  const now = new Date();
  const yyyymmdd = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const hhmm = `${pad(now.getHours())}${pad(now.getMinutes())}`;

  return `PicFit_${yyyymmdd}-${hhmm}.pptx`;
}
