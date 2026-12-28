const AVATAR_COLORS = [
  '#6A3DE8', '#1E63D6', '#C2185B', '#00796B',
  '#B84300', '#2E7D32', '#AD1457', '#00695C',
];

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function getAvatarColor(index: number): string {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}
