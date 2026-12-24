import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui/avatar";

export default function AvatarGroupDemo() {
  return (
    <div className="-space-x-[0.6rem] flex">
      <Avatar className="ring-2 ring-background">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Luke+Tracy"
          alt="Luke Tracy"
        />
        <AvatarFallback>U1</AvatarFallback>
      </Avatar>
      <Avatar className="ring-2 ring-background">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Maya+Chen"
          alt="Maya Chen"
        />
        <AvatarFallback>U2</AvatarFallback>
      </Avatar>
      <Avatar className="ring-2 ring-background">
        <AvatarImage
          src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Sam+Okafor"
          alt="Sam Okafor"
        />
        <AvatarFallback>U3</AvatarFallback>
      </Avatar>
    </div>
  );
}
