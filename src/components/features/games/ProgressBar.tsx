// How many questions of a round are answered. It fills smoothly, unless the
// reader has reduce motion on.
export const ProgressBar = ({
  answeredCount,
  total,
}: {
  answeredCount: number;
  total: number;
}) => (
  <div
    role="progressbar"
    aria-label="答題進度"
    aria-valuemin={0}
    aria-valuemax={total}
    aria-valuenow={answeredCount}
    className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full"
  >
    <div
      className="bg-primary h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500"
      style={{ width: `${(answeredCount / total) * 100}%` }}
    />
  </div>
);
