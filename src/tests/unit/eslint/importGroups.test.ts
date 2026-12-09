// @vitest-environment node

import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import { importGroups } from '../../../../eslint/importGroups.mjs';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester();

const groupError = (group: string, previous: string) => ({
  message: `${group} go before ${previous}, as docs/style-guide.md says.`,
});

const sortError = (source: string, previous: string) => ({
  message: `Sort '${source}' before '${previous}', as docs/style-guide.md says.`,
});

const lines = (...imports: string[]) => imports.join('\n');

ruleTester.run('import-groups', importGroups, {
  valid: [
    lines(
      "import fs from 'node:fs';",
      "import path from 'path';",
      "import { cva } from 'class-variance-authority';",
      "import { z } from 'zod';",
      "import { IconCheck } from '@tabler/icons-react';",
      "import { Button } from '@/components/ui/Button';",
      "import { cn } from '@/lib/utils';",
      "import { Paper } from '../Paper';",
      "import { Board } from './Board';",
      "import '@/styles/globals.css';",
    ),
    // A group can be missing
    lines("import { z } from 'zod';", "import { Board } from './Board';"),
    // Whatever the case of the letters
    lines(
      "import { Button } from '@/components/ui/Button';",
      "import { ButtonLink } from '@/components/ui/ButtonLink';",
      "import { Card } from '@/components/ui/card';",
    ),
    // Side effects can depend on their order, so they keep it
    lines("import './b.css';", "import './a.css';"),
  ],
  invalid: [
    {
      code: lines(
        "import { cn } from '@/lib/utils';",
        "import { z } from 'zod';",
      ),
      errors: [groupError('External packages', '@/ imports')],
      output: lines(
        "import { z } from 'zod';",
        "import { cn } from '@/lib/utils';",
      ),
    },
    {
      code: lines("import { z } from 'zod';", "import fs from 'node:fs';"),
      errors: [groupError('Node.js built-ins', 'external packages')],
      output: lines("import fs from 'node:fs';", "import { z } from 'zod';"),
    },
    {
      code: lines(
        "import { Board } from './Board';",
        "import { cn } from '@/lib/utils';",
      ),
      errors: [groupError('@/ imports', 'relative imports')],
      output: lines(
        "import { cn } from '@/lib/utils';",
        "import { Board } from './Board';",
      ),
    },
    {
      code: lines("import '@/styles/globals.css';", "import { z } from 'zod';"),
      errors: [groupError('External packages', 'side effect imports')],
      output: lines(
        "import { z } from 'zod';",
        "import '@/styles/globals.css';",
      ),
    },
    {
      // Each import out of place, against the latest group before it
      code: lines(
        "import { Board } from './Board';",
        "import { z } from 'zod';",
        "import fs from 'node:fs';",
      ),
      errors: [
        groupError('External packages', 'relative imports'),
        groupError('Node.js built-ins', 'relative imports'),
      ],
      output: lines(
        "import fs from 'node:fs';",
        "import { z } from 'zod';",
        "import { Board } from './Board';",
      ),
    },
    {
      // A package without a scope goes before every package with one
      code: lines(
        "import { IconCheck } from '@tabler/icons-react';",
        "import { useState } from 'react';",
      ),
      errors: [sortError('react', '@tabler/icons-react')],
      output: lines(
        "import { useState } from 'react';",
        "import { IconCheck } from '@tabler/icons-react';",
      ),
    },
    {
      code: lines("import { b } from '@/b';", "import { a } from '@/a';"),
      errors: [sortError('@/a', '@/b')],
      output: lines("import { a } from '@/a';", "import { b } from '@/b';"),
    },
    {
      code: lines(
        "import { cn } from '@/lib/utils';",
        "import { Button } from '@/components/ui/Button';",
        "import { z } from 'zod';",
      ),
      errors: [
        sortError('@/components/ui/Button', '@/lib/utils'),
        groupError('External packages', '@/ imports'),
      ],
      output: lines(
        "import { z } from 'zod';",
        "import { Button } from '@/components/ui/Button';",
        "import { cn } from '@/lib/utils';",
      ),
    },
    {
      // The import that leads a file keeps the comment above it
      code: lines(
        '// Server only',
        '',
        "import { z } from 'zod';",
        "import fs from 'node:fs';",
        '',
        'export const a = 1;',
      ),
      errors: [groupError('Node.js built-ins', 'external packages')],
      output: lines(
        '// Server only',
        '',
        "import fs from 'node:fs';",
        "import { z } from 'zod';",
        '',
        'export const a = 1;',
      ),
    },
    {
      // A comment among the imports could belong to either, so it is left to a person
      code: lines(
        "import { z } from 'zod';",
        '// Our own',
        "import fs from 'node:fs';",
      ),
      errors: [groupError('Node.js built-ins', 'external packages')],
      output: null,
    },
  ],
});
