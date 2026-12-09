// @vitest-environment node

import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import { importGroups } from '../../../../eslint/importGroups.mjs';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester();

const error = (group: string, previous: string) => ({
  message: `${group} go before ${previous}, as docs/style-guide.md says.`,
});

ruleTester.run('import-groups', importGroups, {
  valid: [
    [
      "import fs from 'node:fs';",
      "import path from 'path';",
      "import { z } from 'zod';",
      "import { cn } from '@/lib/utils';",
      "import { Board } from './Board';",
      "import { Paper } from '../Paper';",
      "import '@/styles/globals.css';",
    ].join('\n'),
    // Within a group, any order
    "import { b } from '@/b';\nimport { a } from '@/a';",
    // A group can be missing
    "import { z } from 'zod';\nimport { Board } from './Board';",
  ],
  invalid: [
    {
      code: "import { cn } from '@/lib/utils';\nimport { z } from 'zod';",
      errors: [error('External packages', '@/ imports')],
    },
    {
      code: "import { z } from 'zod';\nimport fs from 'node:fs';",
      errors: [error('Node.js built-ins', 'external packages')],
    },
    {
      code: "import { Board } from './Board';\nimport { cn } from '@/lib/utils';",
      errors: [error('@/ imports', 'relative imports')],
    },
    {
      code: "import '@/styles/globals.css';\nimport { z } from 'zod';",
      errors: [error('External packages', 'side effect imports')],
    },
    {
      // Each import out of place, against the latest group before it
      code: [
        "import { Board } from './Board';",
        "import { z } from 'zod';",
        "import fs from 'node:fs';",
      ].join('\n'),
      errors: [
        error('External packages', 'relative imports'),
        error('Node.js built-ins', 'relative imports'),
      ],
    },
  ],
});
