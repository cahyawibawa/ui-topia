import { CodeBlock } from "@/components/code-block";
import { ComponentLoader } from "@/components/component-loader";
import { getComponentsByName, readRegistrySource } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/registry/ui/tabs";
import type { ComponentPreviewProps } from "@/types/component";

export async function ComponentPreview({
  name,
  align = "center",
  hasReTrigger = false,
  classNameComponentContainer,
  className,
  showV0Button = false,
}: ComponentPreviewProps & {
  align?: "center" | "start" | "end";
  className?: string;
}) {
  const file = getComponentsByName(name)?.files?.[0];
  const code = file ? await readRegistrySource(file) : null;

  return (
    <div className={cn("group not-prose relative flex flex-col", className)}>
      <Tabs defaultValue="preview">
        <TabsList className="bg-transparent p-0 *:data-[slot=tab-indicator]:rounded-lg *:data-[slot=tab-indicator]:bg-accent *:data-[slot=tab-indicator]:shadow-none">
          <TabsTab value="preview" className="rounded-lg">
            Preview
          </TabsTab>
          <TabsTab value="code" className="rounded-lg">
            Code
          </TabsTab>
        </TabsList>

        <TabsPanel
          keepMounted
          data-slot="preview"
          value="preview"
          className="relative rounded-xl border border-muted-foreground/10"
        >
          <div
            data-align={align}
            className={cn(
              "preview flex h-[350px] w-full justify-center overflow-y-auto p-4 data-[align=start]:items-start data-[align=end]:items-end data-[align=center]:items-center max-sm:px-4",
              classNameComponentContainer,
            )}
          >
            <ComponentLoader
              classNameComponentContainer={classNameComponentContainer}
              hasReTrigger={hasReTrigger}
              name={name}
              showV0Button={showV0Button}
            />
          </div>
        </TabsPanel>

        <TabsPanel
          keepMounted
          data-slot="code"
          value="code"
          className="h-[350px] flex-none rounded-xl"
        >
          {code ? (
            <CodeBlock fullHeight showLineNumbers code={code} language="tsx" />
          ) : (
            <div className="p-4 text-destructive text-sm">
              Failed to load component code
            </div>
          )}
        </TabsPanel>
      </Tabs>
    </div>
  );
}
