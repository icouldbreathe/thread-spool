import { SITE } from "@/config";

export const COMMENTS_CONFIG = {
  MAX_POST_LENGTH: SITE.comments.max_post_length,
  MAX_NAME_LENGTH: SITE.comments.max_name_length,
  ALLOW_ANONYMOUS: SITE.comments.allowAnonymous,
  COMMENTS_PER_PAGE: SITE.comments.per_page,
  SHOW_BOTTOM_NAV_COMMENTS_THRESHOLD: 5,
  REPLIES_LIMIT: SITE.comments.replies_limit || 3,
  EDIT_TIME_LIMIT: 15, // in minutes
  ADMIN_GITHUB_USERNAMES: SITE.comments.admin_github_usernames || [],
} as const;
