// The login of a GitHub account when it is known, otherwise the name of the author
export type Contributor = { login: string } | { name: string };

export type EntryHistory = {
  contributors: Contributor[]; // The most recent first
  createdAt: string;
  updatedAt: string;
};
