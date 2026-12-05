/**
 * Приглушённая палитра тегов: мягкие оттенки интерфейса и макросов.
 * Текст на плашках подбирается автоматически через tagTextColor().
 */
export const TAG_COLORS = [
  "#b57e8b",
  "#8fa6bf",
  "#d8ae8f",
  "#9a86b0",
  "#c08ca3",
  "#a98f86",
  "#8c9aa8",
  "#b09a8f",
];

/** Цвета из прежних версий приложения — приводим их к новой гамме. */
const LEGACY_TAG_COLORS: Record<string, string> = {
  "#8d6cab": "#9a86b0",
  "#5c3f7a": "#9a86b0",
  "#8cadd6": "#8fa6bf",
  "#33577a": "#8fa6bf",
  "#ebab8b": "#d8ae8f",
  "#d18c69": "#d8ae8f",
  "#a12c36": "#b57e8b",
  "#a94e86": "#c08ca3",
};

export function tagColor(name: string) {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }
  return TAG_COLORS[hash % TAG_COLORS.length];
}

export function normalizeTagColor(color: string) {
  return LEGACY_TAG_COLORS[color.trim().toLowerCase()] ?? color;
}
