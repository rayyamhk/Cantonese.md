// Takes `count` items at random, each equally likely, without changing `items`
export const sample = <T>(items: T[], count: number, random: () => number) => {
  const pool = [...items];
  return Array.from({ length: Math.min(count, pool.length) }).flatMap(() =>
    pool.splice(Math.floor(random() * pool.length), 1),
  );
};
