export const generateSessionCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';

  for (let index = 0; index < 6; index += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return result;
};

export const formatDuration = (secs: number) => {
  const hours = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const seconds = secs % 60;

  return `${hours > 0 ? `${hours}:` : ''}${mins < 10 ? '0' : ''}${mins}:${seconds < 10 ? '0' : ''}${seconds}`;
};

export const formatCooldown = (secs: number) => {
  const mins = Math.floor(secs / 60);
  const seconds = secs % 60;

  return `${mins}:${seconds < 10 ? '0' : ''}${seconds}`;
};

