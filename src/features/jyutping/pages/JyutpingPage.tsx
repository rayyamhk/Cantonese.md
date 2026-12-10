import type { ReactNode } from 'react';
import { IconKeyboard, IconLanguage } from '@tabler/icons-react';
import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { JyutpingReference } from '@/features/jyutping/components/JyutpingReference';
import { addresses } from '@/lib/addresses';
import { jyutpingPageSeo } from './JyutpingPageSeo';

type Tool = {
  icon: ReactNode;
  title: string;
  description: string;
  href: string;
};

// Only the tools that have shipped, so the hub never promises a game
const tools: Tool[] = [
  {
    icon: <IconKeyboard />,
    title: '粵拼練習',
    description: '睇字打粵拼，一局十題，練熟聲母、韻母同聲調。',
    href: addresses.jyutpingPractice.path,
  },
  {
    icon: <IconLanguage />,
    title: '粵拼轉換器',
    description: '貼入任何中文字或者句子，即刻轉做粵拼。',
    href: addresses.jyutpingConverter.path,
  },
];

export const JyutpingPage = () => {
  return (
    <Layout seo={jyutpingPageSeo()}>
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-2xl">
        <Backdrop />
        <Typography variant="h1">粵拼</Typography>
        <Typography variant="lead">
          粵拼係香港語言學學會（LSHK）制定嘅粵語拼音方案：用英文字母拼出聲母同韻母，再用
          1 至 6 標出聲調。識得粵拼，就可以將粵語嘅讀音準確寫低。
        </Typography>
      </Section>
      <Section className="pb-0 md:pb-0 lg:pb-0">
        <ul className="grid gap-3 md:grid-cols-2 md:gap-6">
          {tools.map((tool) => (
            <li key={tool.href}>
              <Link href={tool.href} className="group block h-full">
                <Card className="group-hover:ring-foreground/20 group-focus-visible:ring-ring h-full transition-shadow">
                  <CardHeader>
                    <Icon>{tool.icon}</Icon>
                    <CardTitle>{tool.title}</CardTitle>
                    <CardDescription>{tool.description}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <JyutpingReference />
    </Layout>
  );
};
