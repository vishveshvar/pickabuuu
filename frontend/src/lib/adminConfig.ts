// ── Admin configuration ───────────────────────────────────────────────────────
// Set VITE_SUPER_ADMIN_EMAIL in your .env file — never hardcode this value.
export const SUPER_ADMIN_EMAIL = import.meta.env.VITE_SUPER_ADMIN_EMAIL as string | undefined;

// Role definitions — controls which admin tabs each role can see.
export const ADMIN_ROLES = {
  super_admin: {
    label: "Super Admin",
    // "team" removed: admin is now a single env credential, so there are no
    // other admins to manage. Re-add if you switch to a multi-admin model.
    tabs: ["analytics", "users", "wishlists", "occasions", "moderation", "payments", "vendors", "audit", "credit_logs", "commitments", "team", "settings"],
  },
  moderator: {
    label: "Moderator",
    tabs: ["analytics", "users", "wishlists", "moderation", "vendors", "commitments"],
  },
  support: {
    label: "Support",
    tabs: ["analytics", "users", "wishlists", "moderation", "vendors", "commitments"],
  },
} as const;

export type AdminRole = keyof typeof ADMIN_ROLES;

// Use the Team tab in the admin panel to grant access to other users.
