"use client";

import { UserRoundPlusIcon, UsersRoundIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui/avatar";
import { Button } from "@/registry/ui/button";
import { Skeleton } from "@/registry/ui/skeleton";

const users = [
  {
    name: "Sarah Johnson",
    role: "Design Engineer",
    followers: "15k",
    image:
      "https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Sarah+Johnson",
    fallback: "SJ",
    delay: 3000,
  },
  {
    name: "Mark Bennett Andersson",
    role: "Product Designer",
    followers: "8k",
    image:
      "https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Mark+Bennett+Andersson",
    fallback: "MA",
    delay: 4000,
  },
  {
    name: "Alex Rivera",
    role: "UI/UX Designer",
    followers: "12k",
    image:
      "https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Alex+Rivera",
    fallback: "AR",
    delay: 3400,
  },
];

function UserCard({ delay, user }: { delay: number; user: (typeof users)[0] }) {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, delay);

    return () => clearTimeout(timer);
  }, [delay]);

  if (!isLoaded) {
    return <UserCardSkeleton />;
  }

  return (
    <>
      <Avatar className="size-10">
        <AvatarImage src={user.image} alt={user.name} />
        <AvatarFallback>{user.fallback}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h4 className="line-clamp-1 font-medium text-sm">{user.name}</h4>
        <div className="flex items-center gap-3 text-muted-foreground text-xs">
          <span className="truncate">{user.role}</span>
          <div className="flex min-w-0 items-center gap-1">
            <UsersRoundIcon className="size-3 shrink-0" />
            <span className="truncate">
              {user.followers}
              <span className="max-sm:hidden"> followers</span>
            </span>
          </div>
        </div>
      </div>
      <Button size="xs">
        <UserRoundPlusIcon />
        Follow
      </Button>
    </>
  );
}

function UserCardSkeleton() {
  return (
    <>
      <Skeleton className="size-10 rounded-full" />
      <div className="flex flex-1 flex-col">
        <Skeleton className="my-0.5 h-4 max-w-54" />
        <div className="flex max-w-54 items-center gap-1">
          <Skeleton className="my-0.5 h-4 w-1/2" />
          <Skeleton className="my-0.5 h-4 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-6 w-17" />
    </>
  );
}

export default function SkeletonDemo() {
  return (
    <div className="flex w-full max-w-92 flex-col gap-6">
      {users.map((user) => (
        <div key={user.fallback} className="flex items-center gap-4">
          <UserCard delay={user.delay} user={user} />
        </div>
      ))}
    </div>
  );
}
