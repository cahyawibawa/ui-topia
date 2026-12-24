import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui/avatar";

export default function AvatarGroupDemo() {
  return (
    <div className="-space-x-[0.6rem] flex">
      <Avatar className="ring-2 ring-background">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Luke+Tracy"
          alt="Luke Tracy"
        />
        <AvatarFallback>LT</AvatarFallback>
      </Avatar>
      <Avatar className="ring-2 ring-background">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Maya+Chen"
          alt="Maya Chen"
        />
        <AvatarFallback>MC</AvatarFallback>
      </Avatar>
      <Avatar className="ring-2 ring-background">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Sam+Okafor"
          alt="Sam Okafor"
        />
        <AvatarFallback>SO</AvatarFallback>
      </Avatar>
    </div>
  );
}
