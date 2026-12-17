import { Fragment } from 'react';
import {
  IconBook,
  IconPalette,
  IconSparkles,
  IconBrandGithub,
  IconMail,
} from '@tabler/icons-react';
import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Icon } from '@/components/ui/Icon';
import { Separator } from '@/components/ui/Separator';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { addresses, githubAddresses } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

const contributions = [
  {
    icon: <IconBook />,
    title: '內容貢獻',
    subtitle: '充實粵語資料庫',
    description:
      '你可以上 GitHub 加新內容，例如未收錄嘅歇後語、老一輩成日講嘅俗語，又或者最新嘅網絡潮語。亦可以改正錯漏、補充現有內容，幫我哋整一個最齊全嘅粵語資料庫。',
  },
  {
    icon: <IconPalette />,
    title: '用戶體驗',
    subtitle: '幫手改善網站設計',
    description:
      '如果你識設計或者寫網頁，歡迎你嚟幫手改善網站嘅介面同使用體驗，等大家用得更舒服、更順。',
  },
  {
    icon: <IconSparkles />,
    title: '任何貢獻',
    subtitle: '你嘅諗法好重要',
    description:
      '唔理係報 Bug、建議新功能、改善網站內容，定係同身邊嘅人宣傳呢個計劃，只要你覺得幫到保育粵語，我哋都好歡迎。',
  },
];

export default function ContributePage() {
  return (
    <Layout
      seo={pageSeo({
        address: addresses.contribute,
        title: '點樣貢獻',
        description:
          '睇吓點樣為 Cantonese.md 出一分力。歡迎任何人一齊參與，用開源嘅方式保育粵語文化。',
      })}
    >
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-lg">
        <Backdrop />
        <Typography variant="h1">點樣貢獻</Typography>
        <Typography variant="lead">
          Cantonese.md 係一個開源計劃，下面幾方面都歡迎你嚟幫手
        </Typography>
        <div className="flex flex-col gap-4 md:flex-row">
          <ButtonLink href={githubAddresses.repository} size="xl">
            <IconBrandGithub className="mr-2 size-5" />去 GitHub 幫手
          </ButtonLink>
          <ButtonLink
            href="mailto:rayyamhkdev@duck.com"
            size="xl"
            variant="outline"
            // Keeps the address on one line on a 320 px phone
            className="max-md:px-5"
          >
            <IconMail className="mr-2 size-5" />
            電郵至 rayyamhkdev@duck.com
          </ButtonLink>
        </div>
      </Section>

      <Section className="flex max-w-3xl flex-col gap-8 md:gap-10">
        {contributions.map(({ icon, title, subtitle, description }, index) => {
          return (
            <Fragment key={index}>
              {index !== 0 && <Separator />}
              <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:gap-10">
                <div className="flex flex-col items-center gap-2 md:w-1/4 md:items-start">
                  <Icon>{icon}</Icon>
                  <Typography variant="h3" className="hidden md:block">
                    {title}
                  </Typography>
                </div>
                <div className="text-center md:w-3/4 md:text-left">
                  <Typography variant="h4" className="mb-3">
                    {subtitle}
                  </Typography>
                  <Typography variant="body" className="text-muted-foreground">
                    {description}
                  </Typography>
                </div>
              </div>
            </Fragment>
          );
        })}
      </Section>
    </Layout>
  );
}
