import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui/avatar";

export default function AvatarDemo() {
  return (
    <Avatar>
      <AvatarImage
        src="https://winkfold.akoder.xyz/api/avatar?variant=bauhaus&shape=circle&name=Luke+Tracy"
        alt="Luke Tracy"
      />
      <AvatarFallback>LT</AvatarFallback>
    </Avatar>
  );
}
