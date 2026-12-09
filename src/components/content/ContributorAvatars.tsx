import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
} from '@/components/ui/Avatar';
import { Link } from '@/components/ui/Link';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/Popover';
import type { Contributor } from '@/configurations/types';
import { getGithubProfilePicUrl, getGithubProfileUrl } from '@/lib/utils';

type ContributorAvatarsProps = {
  contributors: Contributor[];
};

export const ContributorAvatars = ({
  contributors,
}: ContributorAvatarsProps) => (
  <AvatarGroup>
    {contributors.map((contributor, index) =>
      'login' in contributor ? (
        <AccountAvatar key={index} login={contributor.login} />
      ) : (
        <NameAvatar key={index} name={contributor.name} />
      ),
    )}
  </AvatarGroup>
);

const AccountAvatar = ({ login }: { login: string }) => (
  <Link href={getGithubProfileUrl(login)} hideExternalIcon>
    <Avatar>
      <AvatarImage src={getGithubProfilePicUrl(login)} alt={login} />
      <AvatarFallback>{login.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
  </Link>
);

const NameAvatar = ({ name }: { name: string }) => (
  <Popover>
    <PopoverTrigger
      openOnHover
      aria-label={name}
      className="focus-visible:ring-ring/30 relative rounded-full outline-none focus-visible:z-10 focus-visible:ring-3"
    >
      <Avatar>
        <AvatarFallback>{getFirstCharacter(name).toUpperCase()}</AvatarFallback>
      </Avatar>
    </PopoverTrigger>
    <PopoverContent side="top">
      <PopoverTitle>{name}</PopoverTitle>
    </PopoverContent>
  </Popover>
);

const segmenter = new Intl.Segmenter('zh-HK');

// What a reader sees as one character can be several, such as an emoji
const getFirstCharacter = (text: string) =>
  [...segmenter.segment(text)][0]?.segment ?? '';
