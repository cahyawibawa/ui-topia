import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui/avatar";

export default function AvatarRadiusDemo() {
  return (
    <div className="flex items-center gap-4">
      <Avatar className="rounded-md">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=square&name=Luke+Tracy"
          alt="User"
        />
        <AvatarFallback>AV</AvatarFallback>
      </Avatar>
      <Avatar className="rounded-xl">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=square&name=Luke+Tracy"
          alt="User"
        />
        <AvatarFallback>AV</AvatarFallback>
      </Avatar>
      <Avatar className="rounded-full">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=square&name=Luke+Tracy"
          alt="User"
        />
        <AvatarFallback>AV</AvatarFallback>
      </Avatar>
    </div>
  );
}
