import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import type { ContentType } from '@/configurations/registry';
import { homepage } from '../../package.json';

// Since tailwind-merge 3.7.1, `text-*` no longer removes an earlier `leading-*`.
// Typography relies on that, e.g. `text-base` overriding the code variant's `leading-none`.
const twMerge = extendTailwindMerge({
  extend: { conflictingClassGroups: { 'font-size': ['leading'] } },
});

export const cn = (...inputs: ClassValue[]) => {
  return twMerge(clsx(inputs));
};

export const getGithubHomepageUrl = () => homepage;

export const getGithubMarkdownUrl = (
  contentType: ContentType,
  fileName: string,
) =>
  `${homepage}/blob/main/src/contents/${contentType}/${encodeURIComponent(
    fileName,
  )}.md`;

// A new issue from a template in .github/ISSUE_TEMPLATE, filled in for the
// reader to send or change
export const getGithubNewIssueUrl = (issue: {
  template: string;
  title: string;
  body: string;
}) => `${homepage}/issues/new?${new URLSearchParams(issue)}`;

export const getGithubProfileUrl = (username: string) =>
  `https://github.com/${username}`;

export const getGithubProfilePicUrl = (username: string) =>
  `https://github.com/${username}.png?size=32`;

export const getDateString = (date: Date) => date.toISOString().slice(0, 10);
