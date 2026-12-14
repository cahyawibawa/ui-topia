import registry from "@/registry.json" with { type: "json" };

export interface RegistryItem {
  name: string;
  type: string;
  title?: string;
  description?: string;
  categories?: string[];
  files?: Array<{
    path: string;
    content?: string;
    type?: string;
    target?: string;
  }>;
  dependencies?: string[];
  registryDependencies?: string[];
}

const components = registry.items as RegistryItem[];

const PATH_MAPPINGS = {
  "@/registry/hooks": "@/hooks",
  "@/registry/lib": "@/lib",
  "@/registry/ui": "@/components/ui",
} as const;

export function getComponentsByName(name: string): RegistryItem | null {
  return components.find((item) => item.name === name) ?? null;
}

export function convertRegistryPaths(content: string): string {
  return Object.entries(PATH_MAPPINGS).reduce(
    (acc, [from, to]) => acc.replace(new RegExp(from, "g"), to),
    content,
  );
}
