# Adding a New Content Type

> Step-by-step tutorial for extending the project with a new content type using the extensible registry pattern.

For an overview of the registry architecture, see [Technical Architecture](./architecture.md#data--content-architecture).

## Step 1: Define the Zod Schema

Create a schema file at `src/configurations/schemas/<type>.ts` (using `slangs` as an example):

```ts
import { z } from 'zod';
import { BaseFrontmatterSchema, JyutpingSchema } from './baseSchema';

export const SlangFrontmatterSchema = BaseFrontmatterSchema.extend({
  term: z.string().min(1),
  termJyutping: JyutpingSchema,
  meaning: z.string().min(1),
});

export type SlangFrontmatter = z.infer<typeof SlangFrontmatterSchema>;
```

It is mandatory for all content schemas to extend `BaseFrontmatterSchema`, which automatically provides the `id` field.

## Step 2: Register the Content Type

1. **Update `ContentTypeSchema`:** Append the new type to the enum in `src/configurations/schemas/contentTypeSchema.ts`:

   ```ts
   export const ContentTypeSchema = z.enum(['idioms', 'slangs']);
   ```

2. **Add to `contentRegistry`:** Define the standard label, assign the corresponding schema, and name the frontmatter field that each file name must equal inside `src/configurations/registry.ts`:

   ```ts
   import { SlangFrontmatterSchema } from './schemas/slangs';

   export const contentRegistry = {
     idioms: {/* existing */},
     slangs: {
       contentType: 'slangs',
       schema: SlangFrontmatterSchema,
       fileNameField: 'term',
       label: '俗語',
     },
   } as const satisfies { [K in ContentType]: ContentRegistryConfig<K> };
   ```

## Step 3: Implement Providers and Renderers

Integrate the new content type systematically across the application by updating the corresponding configuration files:

1. **`src/configurations/renderers.tsx`**: Add what shared components need, such as the card in a list, the item in search results and the title of the suggestions.
2. **`src/configurations/searchProviders.ts`**: List the parts of an entry that the global search looks at, in reading order with the term first, each with its Jyutping.
3. **`src/configurations/seoProviders.ts`**: Give `pageSeo` what is particular to the list and detail pages: their titles and descriptions, what each page is about in JSON-LD, and the dates and authors of an entry. `pageSeo` adds the rest, such as the name of the site and the breadcrumb.
4. **`src/configurations/templateProviders.ts`**: Define the default Markdown template structure, establishing a boilerplate for the content generation script.

## Step 4: Create the Pages

Each content type owns its pages (see [ADR 0001](./adr/0001-content-types-own-their-pages.md)). Create a folder at `src/pages/<type>/` with two pages, using `src/pages/idioms/` as an example:

1. **`index.tsx`**: The list page at `/<type>`. Give it a heading and an introduction, then the shared `EntryList` for the cards, their order and their pages. Export `getStaticProps = routeHandlers.getListPageStaticProps('<type>')`.
2. **`[fileName].tsx`**: The entry page at `/<type>/<fileName>`. Pass the heading of the entry to the shared `HeroSection`, then render the article and the suggestions. Export `getStaticPaths` and `getStaticProps` from `routeHandlers.getDetailPageStaticPaths('<type>')` and `routeHandlers.getDetailPageStaticProps('<type>')`.

Anything that only this content type shows, such as a game or a table, goes straight into its pages. Put the components that only this content type uses, such as its card, in `src/components/content/<type>/`, and the ones every content type uses in `src/components/content/`.

## Step 5: Create Data Entries

Utilize the provided CLI tool to create your first piece of content (e.g., `揸流攤`). This will automatically create the `src/contents/slangs` directory if it doesn't already exist and prepopulate the `揸流攤.md` frontmatter from the template provider:

```bash
pnpm gen:content slangs "揸流攤"
```

## Step 6: Validate and Build

Ensure your newly added content and configuration schemas are fully compliant by running every command in the [Validation Checklist](./development.md#validation-checklist).
