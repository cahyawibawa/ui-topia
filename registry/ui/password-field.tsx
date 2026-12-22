"use client";

import { PasswordFieldPreview as PasswordFieldPrimitive } from "@base-ui/react/password-field";
import { cn } from "cn";
import { EyeIcon, EyeOffIcon } from "lucide-react";

function PasswordField(props: PasswordFieldPrimitive.Root.Props) {
  return <PasswordFieldPrimitive.Root data-slot="password-field" {...props} />;
}

function PasswordFieldGroup({
  className,
  ...props
}: PasswordFieldPrimitive.Group.Props) {
  return (
    <PasswordFieldPrimitive.Group
      className={cn(
        "relative flex w-full justify-between rounded-lg border border-input bg-background bg-clip-padding text-base/5 shadow-xs ring-ring/24 transition-shadow before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] not-data-disabled:not-focus-within:not-aria-invalid:before:shadow-[0_1px_--theme(--color-black/4%)] focus-within:border-ring focus-within:ring-[3px] has-aria-invalid:border-destructive/36 focus-within:has-aria-invalid:border-destructive/64 focus-within:has-aria-invalid:ring-destructive/48 data-disabled:pointer-events-none data-disabled:opacity-64 sm:text-sm dark:bg-input/32 dark:not-in-data-[slot=group]:bg-clip-border dark:has-aria-invalid:ring-destructive/24 dark:not-data-disabled:not-focus-within:not-aria-invalid:before:shadow-[0_-1px_--theme(--color-white/8%)] [&:is([data-disabled],:focus-within,[aria-invalid])]:shadow-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className,
      )}
      data-slot="password-field-group"
      {...props}
    />
  );
}

function PasswordFieldInput({
  className,
  ...props
}: PasswordFieldPrimitive.Input.Props) {
  return (
    <PasswordFieldPrimitive.Input
      className={cn(
        "min-w-0 flex-1 rounded-s-[inherit] bg-transparent px-[calc(--spacing(3)-1px)] py-[calc(--spacing(1.5)-1px)] outline-none placeholder:text-muted-foreground/64",
        className,
      )}
      data-slot="password-field-input"
      {...props}
    />
  );
}

const indicator =
  "col-start-1 row-start-1 transition-[opacity,scale,filter] duration-150 ease-out data-ending-style:scale-75 data-starting-style:scale-75 data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:blur-[2px] data-starting-style:blur-[2px] motion-reduce:transition-none";

function PasswordFieldToggle({
  className,
  "aria-label": ariaLabel = "Show password",
  ...props
}: PasswordFieldPrimitive.Toggle.Props) {
  return (
    <PasswordFieldPrimitive.Toggle
      aria-label={ariaLabel}
      className={cn(
        "relative flex shrink-0 cursor-pointer items-center justify-center rounded-e-[calc(var(--radius-lg)-1px)] px-[calc(--spacing(3)-1px)] text-muted-foreground transition-colors pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 hover:text-foreground",
        className,
      )}
      data-slot="password-field-toggle"
      {...props}
    >
      <span className="grid size-4 place-items-center">
        <PasswordFieldPrimitive.ToggleIndicator
          match="off"
          className={indicator}
        >
          <EyeOffIcon />
        </PasswordFieldPrimitive.ToggleIndicator>
        <PasswordFieldPrimitive.ToggleIndicator
          match="on"
          className={indicator}
        >
          <EyeIcon />
        </PasswordFieldPrimitive.ToggleIndicator>
      </span>
    </PasswordFieldPrimitive.Toggle>
  );
}

export {
  PasswordField,
  PasswordFieldGroup,
  PasswordFieldInput,
  PasswordFieldToggle,
};
