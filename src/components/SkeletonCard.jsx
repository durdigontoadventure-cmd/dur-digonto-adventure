export default function SkeletonCard() {
  return (
    <div className="card overflow-hidden animate-pulse">
      <div className="skeleton h-48 w-full"></div>
      <div className="p-4 space-y-3">
        <div className="skeleton h-5 w-3/4 rounded"></div>
        <div className="skeleton h-4 w-1/2 rounded"></div>
        <div className="flex gap-2">
          <div className="skeleton h-8 w-20 rounded-lg"></div>
          <div className="skeleton h-8 w-20 rounded-lg"></div>
        </div>
        <div className="skeleton h-4 w-full rounded"></div>
        <div className="skeleton h-4 w-2/3 rounded"></div>
      </div>
    </div>
  );
}