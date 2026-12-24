import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui/avatar";

export default function AvatarSizeDemo() {
  return (
    <div className="flex items-center gap-4">
      <Avatar>
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Luke+Tracy"
          alt="User"
        />
        <AvatarFallback>AV</AvatarFallback>
      </Avatar>
      <Avatar className="size-12">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Luke+Tracy"
          alt="User"
        />
        <AvatarFallback>AV</AvatarFallback>
      </Avatar>
      <Avatar className="size-16">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Luke+Tracy"
          alt="User"
        />
        <AvatarFallback>AV</AvatarFallback>
      </Avatar>
    </div>
  );
}
