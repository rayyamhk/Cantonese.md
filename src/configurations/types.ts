import type z from 'zod';
import type { ContentRegistry, ContentType } from './registry';

export type Frontmatter<T extends ContentType> = z.infer<
  ContentRegistry[T]['schema']
>;

export type EntryHistory = {
  contributors: string[];
  createdAt: string;
  updatedAt: string;
};

export type SearchMetadata = {
  searchText: string;
  searchJyutping: string;
};

export type EntrySummary<T extends ContentType = ContentType> = Frontmatter<T> &
  EntryHistory &
  SearchMetadata & {
    fileName: string;
    contentType: T;
  };

export type Entry<T extends ContentType = ContentType> = EntrySummary<T> & {
  content: string;
};
