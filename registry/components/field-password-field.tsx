import { Field, FieldDescription, FieldLabel } from "@/registry/ui/field";
import {
  PasswordField,
  PasswordFieldGroup,
  PasswordFieldInput,
  PasswordFieldToggle,
} from "@/registry/ui/password-field";

export default function FieldPasswordFieldDemo() {
  return (
    <Field>
      <FieldLabel>New password</FieldLabel>
      <PasswordField>
        <PasswordFieldGroup>
          <PasswordFieldInput autoComplete="new-password" minLength={8} />
          <PasswordFieldToggle />
        </PasswordFieldGroup>
      </PasswordField>
      <FieldDescription>Use at least 8 characters.</FieldDescription>
    </Field>
  );
}
