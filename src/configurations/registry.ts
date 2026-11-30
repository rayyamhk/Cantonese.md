import type z from 'zod';
import { ContentTypeSchema } from './schemas/contentTypeSchema';
import { IdiomFrontmatterSchema } from './schemas/idioms';

export type ContentType = z.infer<typeof ContentTypeSchema>;

// `typeof contentRegistry` gives us a strongly typed object that maps each ContentType to its configuration.
// The `satisfies` keyword ensures that the `contentRegistry` object has the correct shape.
export type ContentRegistry = typeof contentRegistry;

type ContentRegistryConfig<T extends ContentType> = {
  contentType: T;
  schema: z.ZodType;
  fileNameField: string; // The frontmatter field that the file name must equal
  label: string;
};

export const contentRegistry = {
  idioms: {
    contentType: 'idioms', // This should match the key name and the content directory name
    schema: IdiomFrontmatterSchema,
    fileNameField: 'term',
    label: '歇後語',
  },
} as const satisfies { [K in ContentType]: ContentRegistryConfig<K> };

export const contentTypes = Object.values(contentRegistry).map(
  (config) => config.contentType,
);
