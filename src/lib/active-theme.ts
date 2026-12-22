// The retired catalogue remains in source for migration, but never appears in the product.
// Existing invitations and legacy links always use the currently supported presentation.
export const ACTIVE_THEME = {
  id: "t15",
  name: "Warahmah • Burgundy",
  thumbnail: "✦",
  type: "gratis" as const,
  popular: true,
};

export const availableTemplates = [ACTIVE_THEME];
export const normalizeTheme = (_themeId?: string | null) => ACTIVE_THEME.id;
