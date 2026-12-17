import { Fragment } from 'react';
import { IconHeartHandshake, IconCpu, IconBook } from '@tabler/icons-react';
import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/components/ui/Link';
import { Separator } from '@/components/ui/Separator';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { addresses } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

const mission = [
  {
    icon: <IconBook />,
    title: '文化保育',
    subtitle: '留住民間嘅語言智慧',
    description:
      '粵語有好多民間智慧同獨特嘅講法，好似歇後語、俗語咁。不過時代唔同咗，好多珍貴嘅本土語言文化都慢慢流失緊。Cantonese.md 想做一個現代化、易用又開放嘅平台，將呢啲寶貴嘅粵語文化好好咁保存落嚟。',
  },
  {
    icon: <IconHeartHandshake />,
    title: '完全開源',
    subtitle: '一齊建立社群知識庫',
    description:
      '呢個計劃係完全開源嘅。唔理你係從細講粵語、研究文化，定係純粹鍾意粵語，我哋都歡迎你嚟幫手。你可以加新詞彙、改正錯漏，又或者幫手改善網站，為保育粵語出一分力。',
  },
  {
    icon: <IconCpu />,
    title: 'AI 數據集',
    subtitle: '為 AI 時代做好準備',
    description:
      '喺 AI 時代，一種語言生唔生存到，好睇佢喺網上留低幾多嘢。偏偏高質素嘅粵語資料好少，而家嘅 AI 處理粵語仲有好大進步空間。Cantonese.md 將所有資料用 Markdown (.md) 格式儲存，唔單止方便大家上 GitHub 一齊改，仲可以做高質素嘅粵語數據集，幫 AI 更加識聽、識講粵語。',
  },
];

export default function AboutUsPage() {
  return (
    <Layout
      seo={pageSeo({
        address: addresses.aboutUs,
        title: '關於我哋',
        description:
          '了解 Cantonese.md 想做啲咩。我哋一心保育粵語文化，同時整一個高質素、開源嘅 AI 訓練語料庫。',
      })}
    >
      <Section className="flex max-w-2xl flex-col items-center gap-6 text-center">
        <Backdrop />
        <Typography variant="h1">關於我哋</Typography>
        <Typography variant="lead">
          Cantonese.md
          係一個由開源社群推動嘅計劃，大家一齊記低、整理同傳承我哋嘅粵語文化。
        </Typography>
      </Section>

      <Section className="flex max-w-3xl flex-col gap-8 md:gap-10">
        {mission.map(({ icon, title, subtitle, description }, index) => {
          return (
            <Fragment key={title}>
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

      <Section className="flex max-w-3xl flex-col gap-4">
        <Typography variant="h3">鳴謝</Typography>
        <Typography variant="body" className="text-muted-foreground">
          文章嘅粵拼同粵拼轉換器，都用{' '}
          <Link
            href="https://github.com/CanCLID/to-jyutping"
            className="underline underline-offset-4"
          >
            to-jyutping
          </Link>{' '}
          自動標註，以 BSD-2-Clause 授權使用。to-jyutping
          連同佢內置嘅字詞讀音，由粵語計算語言學基礎建設組（CanCLID）開發同維護。自動標註嘅粵拼唔屬於本站以
          CC0 釋出嘅資料。
        </Typography>
        <Typography variant="body" className="text-muted-foreground">
          粵拼Ladder同粵拼Jyutdle接受嘅讀音，來自 CanCLID 嘅{' '}
          <Link
            href="https://github.com/CanCLID/rime-cantonese-upstream"
            className="underline underline-offset-4"
          >
            rime-cantonese
          </Link>{' '}
          字表，以 CC BY 4.0 授權使用。呢啲讀音唔屬於本站以 CC0 釋出嘅資料。
        </Typography>
        <Typography variant="body" className="text-muted-foreground">
          本站嘅讀音錄音由林璃蝶女士為{' '}
          <Link
            href="https://words.hk/"
            className="underline underline-offset-4"
          >
            粵典 words.hk
          </Link>{' '}
          錄製，獲粵典授權使用。呢批錄音唔屬於本站以 CC0 釋出嘅資料。
        </Typography>
      </Section>
    </Layout>
  );
}
