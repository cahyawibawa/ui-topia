import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/registry/ui/navigation-menu";

export default function NavigationMenuSimple() {
  return (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Account</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid min-w-44 gap-1">
              <li>
                <NavigationMenuLink active href="#">
                  Profile
                </NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#">Billing</NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#">Sign out</NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
