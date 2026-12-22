import {
  PasswordField,
  PasswordFieldGroup,
  PasswordFieldInput,
  PasswordFieldToggle,
} from "@/registry/ui/password-field";

export default function PasswordFieldDisabled() {
  return (
    <PasswordField disabled>
      <PasswordFieldGroup>
        <PasswordFieldInput
          aria-label="Password"
          defaultValue="hunter2hunter2"
        />
        <PasswordFieldToggle />
      </PasswordFieldGroup>
    </PasswordField>
  );
}
