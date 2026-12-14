import { Button } from "@/registry/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/registry/ui/drawer";

const tracks = Array.from({ length: 14 }, (_, index) => `Track ${index + 1}`);

export default function DrawerSnapPoints() {
  return (
    <Drawer defaultSnapPoint="240px" snapPoints={["240px", 1]}>
      <DrawerTrigger render={<Button variant="outline" />}>
        Open with snap points
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Playlist</DrawerTitle>
          <DrawerDescription>
            Drag the handle up to expand, or down to collapse and dismiss.
          </DrawerDescription>
        </DrawerHeader>
        <ul className="grid gap-1 px-4 text-sm">
          {tracks.map((track) => (
            <li className="rounded-lg px-2 py-2 hover:bg-accent" key={track}>
              {track}
            </li>
          ))}
        </ul>
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
