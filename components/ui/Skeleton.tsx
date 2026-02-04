import React from 'react';

export const Skeleton = ({ className }: { className?: string }) => {
  return (
    <div className={`animate-pulse bg-surfaceHighlight rounded ${className}`} />
  );
};

export const CardSkeleton = () => (
  <div className="space-y-4 border border-surfaceHighlight p-6 rounded-xl bg-surface/50">
    <Skeleton className="h-6 w-1/3" />
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-5/6" />
    <div className="pt-4 space-y-2">
      <Skeleton className="h-10 w-full" />
    </div>
  </div>
);