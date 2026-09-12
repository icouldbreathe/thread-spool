export const COMMENT_LAYOUT = {
  AVATAR_SIZE: 32,
  GAP: 8, // gap-x-2
  // The indentation for the content (Avatar + Gap)
  get CONTENT_INDENT() {
    return this.AVATAR_SIZE + this.GAP;
  },
  // The position of the thread line (Center of Avatar)
  get LINE_POSITION() {
    return this.AVATAR_SIZE / 2;
  },
  // The negative margin needed to pull the line back to the center of the avatar
  get LINE_OFFSET() {
    return this.LINE_POSITION - this.CONTENT_INDENT;
  },
};
