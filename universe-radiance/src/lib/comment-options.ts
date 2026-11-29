import type { SiteCommentType } from "./types";

export const SITE_COMMENT_TYPE_LABELS: Record<SiteCommentType, string> = {
  comment: "Comment",
  feedback: "Feedback",
  suggestion: "Suggestion",
  question: "Question",
};

export const SITE_COMMENT_TYPE_OPTIONS = Object.entries(
  SITE_COMMENT_TYPE_LABELS
) as [SiteCommentType, string][];
