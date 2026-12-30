import { Skeleton } from '@/components/ui/skeleton';

type LoadingSkeletonProps = {
  type?: 'list' | 'cards' | 'form' | 'permissions';
  count?: number;
  label: string;
  withStatus?: boolean;
};

export function LoadingSkeleton({
  type = 'list',
  count = 4,
  label,
  withStatus = false,
}: LoadingSkeletonProps) {
  if (type === 'form') {
    return (
      <div className="space-y-5 p-6" role="status" aria-busy="true" aria-label={label}>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (type === 'permissions') {
    return (
      <div className="space-y-4" role="status" aria-busy="true" aria-label={label}>
        <Skeleton className="h-5 w-56" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (type === 'cards') {
    return (
      <div
        className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        role="status"
        aria-busy="true"
        aria-label={label}
      >
        {Array.from({ length: count }, (_, index) => (
          <div className="rounded-xl border border-border p-5" key={index} aria-hidden="true">
            <Skeleton className="mb-4 size-10 rounded-full" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="mt-3 h-4 w-1/2" />
            <Skeleton className="mt-5 h-8 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <ul
      className="m-0 list-none p-0"
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      {Array.from({ length: count }, (_, index) => (
        <li
          className={`grid min-h-[78px] grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-[10px] gap-y-[10px] px-[17px] py-[14px] first:border-t-0 min-[801px]:grid-cols-[38px_minmax(0,1fr)_auto] min-[801px]:gap-[14px] min-[801px]:px-6 min-[801px]:py-[13px] [&+li]:border-t [&+li]:border-border${withStatus ? ' min-[801px]:grid-cols-[38px_minmax(0,1fr)_minmax(110px,0.4fr)_minmax(190px,auto)]' : ''}`}
          key={index}
          aria-hidden="true"
        >
          <Skeleton className="size-9 shrink-0 rounded-xl" />
          <div className="grid min-w-0 gap-[5px]">
            <Skeleton className="h-4 w-40 max-w-[55vw]" />
            <Skeleton className="mt-2 h-3 w-32 max-w-[65vw]" />
          </div>
          <Skeleton className="ml-auto h-7 w-20 rounded-full" />
          {withStatus && <Skeleton className="ml-4 h-3 w-16" />}
        </li>
      ))}
    </ul>
  );
}
