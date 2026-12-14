import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/registry/ui/navigation-menu";

const components = [
  {
    title: "Dialog",
    description: "A window on top of the page that asks for a decision.",
  },
  {
    title: "Tabs",
    description: "Switch between views of the same content.",
  },
  {
    title: "Tooltip",
    description: "A short hint when you hover or focus an element.",
  },
  {
    title: "Menu",
    description: "A list of actions in a dropdown with keyboard navigation.",
  },
];

const guides = ["Getting started", "Theming", "Accessibility"];

export default function NavigationMenuDemo() {
  return (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Components</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-1 sm:w-[28rem] sm:grid-cols-2">
              {components.map((item) => (
                <li key={item.title}>
                  <NavigationMenuLink href="#">
                    <span className="font-medium">{item.title}</span>
                    <span className="text-muted-foreground">
                      {item.description}
                    </span>
                  </NavigationMenuLink>
                </li>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuTrigger>Guides</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid min-w-48 gap-1">
              {guides.map((title) => (
                <li key={title}>
                  <NavigationMenuLink href="#">{title}</NavigationMenuLink>
                </li>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuLink href="#" variant="bar">
            Changelog
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
