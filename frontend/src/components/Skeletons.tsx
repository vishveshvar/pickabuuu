import { Skeleton } from "@/components/ui/skeleton";

export function WishlistCardSkeleton() {
  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-11 w-11 rounded-full shrink-0" />
        <Skeleton className="h-6 w-20 rounded-full shrink-0" />
      </div>

      <div className="flex-1 space-y-2 mt-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-2/3" />
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-border/60">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-5 rounded-full shrink-0" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-4 w-16 shrink-0" />
      </div>
    </div>
  );
}

export function VendorCardSkeleton() {
  return (
    <div className="block bg-card border border-border rounded-2xl overflow-hidden">
      {/* Banner */}
      <Skeleton className="w-full aspect-square rounded-none" />

      {/* Body */}
      <div className="p-4 space-y-3">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
        
        <div className="flex items-center justify-between pt-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
    </div>
  );
}

export function VendorProfileSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="w-full h-48 md:h-72 bg-secondary/50 animate-pulse relative">
        <div className="container max-w-5xl h-full relative">
          <Skeleton className="absolute -bottom-16 md:-bottom-24 left-4 h-32 w-32 md:h-48 md:w-48 rounded-full border-4 border-background" />
        </div>
      </div>
      <div className="container max-w-5xl mt-20 md:mt-28 space-y-8 pb-20">
        <div className="space-y-4">
          <Skeleton className="h-10 w-3/4 max-w-md" />
          <Skeleton className="h-6 w-1/2" />
          <div className="flex gap-4 pt-2">
            <Skeleton className="h-10 w-32 rounded-full" />
            <Skeleton className="h-10 w-10 rounded-full" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-6">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PublicWishlistSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="w-full h-48 md:h-80 bg-secondary/50 animate-pulse relative">
        <div className="container max-w-5xl h-full relative">
          <Skeleton className="absolute -bottom-12 md:-bottom-16 left-4 md:left-8 h-24 w-24 md:h-32 md:w-32 rounded-full border-4 border-background" />
        </div>
      </div>
      
      <div className="container max-w-5xl mt-16 md:mt-24 space-y-8 pb-20">
        <div className="space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-2/3 max-w-lg" />
          <Skeleton className="h-4 w-1/2" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-10">
          {[1,2,3,4,5,6,7,8].map(i => (
            <div key={i} className="space-y-3">
              <Skeleton className="w-full aspect-square rounded-2xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
