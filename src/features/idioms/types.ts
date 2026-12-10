// The login of a GitHub account when it is known, otherwise the name of the author
export type Contributor = { login: string } | { name: string };

export type EntryHistory = {
  contributors: Contributor[]; // The most recent first
  createdAt: string;
  updatedAt: string;
};

// What code for any content type reads from the frontmatter: the id, and the
// Jyutping of the term, which the entries are sorted by
export type BaseFrontmatter = { id: string; termJyutping: string };

// The frontmatter of an entry, with its history and the name of its file. Each
// content type has frontmatter of its own.
export type EntrySummary<F extends BaseFrontmatter = BaseFrontmatter> = F &
  EntryHistory & {
    fileName: string;
  };

export type Entry<F extends BaseFrontmatter = BaseFrontmatter> =
  EntrySummary<F> & {
    content: string;
  };
