import type { MDXComponents } from "mdx/types";
import ComponentCli from "@/components/cli-commands";
import { CodeCollapsibleWrapper } from "@/components/code-collapsible-wrapper";
import { CodeTabs } from "@/components/code-tabs";
import { ComponentPreview } from "@/components/component-preview";
import { ComponentCollapse } from "@/components/component-preview-collapse";
import { ComponentSource } from "@/components/component-source";
import { CardStackTuner } from "@/components/docs/demos/card-stack-tuner";
import { CassettePlayerDemo } from "@/components/docs/demos/cassette-player";
import {
  ConcentricCardDemo,
  ConcentricPlaygroundDemo,
} from "@/components/docs/demos/concentric-radius";
import { DynamicIslandDemo } from "@/components/docs/demos/dynamic-island";
import {
  FontSmoothingCompareDemo,
  FontSmoothingDemo,
  FontSmoothingWeightsDemo,
} from "@/components/docs/demos/font-smoothing";
import { ForecastListDemo } from "@/components/docs/demos/forecast-list";
import { MorphingToolbarDemo } from "@/components/docs/demos/morphing-toolbar";
import { PhotoStackDemo } from "@/components/docs/demos/photo-stack";
import { ShelfDropDemo } from "@/components/docs/demos/shelf-drop";
import { SmoothCaretDemo } from "@/components/docs/demos/smooth-caret";
import { SpecimenStackDemo } from "@/components/docs/demos/specimen-stack";
import { StampCollectionDemo } from "@/components/docs/demos/stamp-collection";
import { StickerPeelDemo } from "@/components/docs/demos/sticker-peel";
import {
  TabularNumsDemo,
  TabularTableDemo,
  TabularTimerDemo,
} from "@/components/docs/demos/tabular-numbers";
import { TearCalendarDemo } from "@/components/docs/demos/tear-calendar";
import { TextRevealDemo } from "@/components/docs/demos/text-reveal";
import {
  RollTypeDemo,
  ShutterTypeDemo,
  SmearTypeDemo,
  StackTypeDemo,
  WarpTypeDemo,
} from "@/components/docs/demos/type";
import { MakerCredit } from "@/components/docs/maker-credit";
import { Callout, DocsPre, Step, Steps } from "@/components/docs/mdx";
import { ResourceGroup } from "@/components/docs/resources";
import { InstallCommand } from "@/components/install-command";
import { cn } from "@/lib/utils";
import { getIconForLanguageExtension } from "@/registry/components/icons";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/registry/ui/tabs";

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    CodeCollapsibleWrapper,
    blockquote: (props) => <Callout>{props.children}</Callout>,

    Callout,
    // Injected under the showcase by content-collections.ts, tucked into the
    // gap the showcase leaves below it.
    MakerCredit: (props) => (
      <div className="not-prose -mt-6 flex justify-end pr-1">
        <MakerCredit {...props} />
      </div>
    ),
    ResourceGroup,
    CardStackTuner,
    ConcentricCardDemo,
    DynamicIslandDemo,
    SmoothCaretDemo,
    StackTypeDemo,
    ForecastListDemo,
    MorphingToolbarDemo,
    PhotoStackDemo,
    CassettePlayerDemo,
    ShelfDropDemo,
    SpecimenStackDemo,
    StampCollectionDemo,
    StickerPeelDemo,
    TearCalendarDemo,
    TextRevealDemo,
    RollTypeDemo,
    ShutterTypeDemo,
    SmearTypeDemo,
    WarpTypeDemo,
    ConcentricPlaygroundDemo,
    FontSmoothingCompareDemo,
    FontSmoothingDemo,
    FontSmoothingWeightsDemo,
    TabularNumsDemo,
    TabularTableDemo,
    TabularTimerDemo,
    ComponentCli,
    CodeTabs,
    InstallCommand,
    ComponentCollapse: ({
      name,
      ...props
    }: { name: string } & React.ComponentProps<typeof ComponentCollapse>) => {
      return <ComponentCollapse name={name} {...props} />;
    },
    ComponentPreview: ({
      name,
      ...props
    }: { name: string } & React.ComponentProps<typeof ComponentPreview>) => {
      return <ComponentPreview name={name} {...props} />;
    },
    ComponentSource: ({
      name,
      title,
      ...props
    }: { name: string; title?: string } & React.ComponentProps<
      typeof ComponentSource
    >) => {
      return <ComponentSource name={name} title={title} {...props} />;
    },
    pre: DocsPre,
    figure: ({ className, ...props }: React.ComponentProps<"figure">) => (
      <figure className={className} {...props} />
    ),
    figcaption: ({
      className,
      children,
      ...props
    }: React.ComponentProps<"figcaption">) => {
      const iconExtension =
        "data-language" in props && typeof props["data-language"] === "string"
          ? getIconForLanguageExtension(props["data-language"])
          : null;

      return (
        <figcaption
          className={cn(
            "flex items-center gap-2 text-code-foreground [&_svg]:size-5 [&_svg]:text-code-foreground [&_svg]:opacity-70 sm:[&_svg]:size-4",
            className,
          )}
          {...props}
        >
          {iconExtension}
          {children}
        </figcaption>
      );
    },
    Step,
    Steps,
    code: ({
      className,
      __raw__,
      __src__,
      ...props
    }: React.ComponentProps<"code"> & {
      __raw__?: string;
      __src__?: string;
    }) => {
      // Inline Code.
      if (typeof props.children === "string") {
        return (
          <code
            className={cn(
              "relative rounded-md bg-muted px-[0.3rem] py-[0.2rem] font-mono text-[0.8rem] outline-none",
              className,
            )}
            {...props}
          />
        );
      }

      // Default codeblock.
      return <code {...props} />;
    },
    ...components,
    Tabs: ({ className, ...props }: React.ComponentProps<typeof Tabs>) => {
      return <Tabs className={cn(className)} {...props} />;
    },
    TabsList: ({
      className,
      ...props
    }: React.ComponentProps<typeof TabsList>) => (
      <TabsList
        className={cn(
          "bg-transparent p-0 *:data-[slot=tab-indicator]:rounded-lg *:data-[slot=tab-indicator]:bg-accent *:data-[slot=tab-indicator]:shadow-none",
          className,
        )}
        {...props}
      />
    ),
    TabsTab: ({
      className,
      ...props
    }: React.ComponentProps<typeof TabsTab>) => (
      <TabsTab className={cn("rounded-lg", className)} {...props} />
    ),
    TabsPanel: ({
      className,
      ...props
    }: React.ComponentProps<typeof TabsPanel>) => (
      <TabsPanel
        className={cn(
          "relative [&>.steps]:mt-6 [&_h3]:font-medium [&_h3]:text-base *:[figure]:first:mt-0",
          className,
        )}
        {...props}
      />
    ),
    Tab: ({ className, ...props }: React.ComponentProps<"div">) => (
      <div className={cn(className)} {...props} />
    ),
  };
}

export const useMDXComponents = getMDXComponents;
