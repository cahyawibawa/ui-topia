import {
  PasswordField,
  PasswordFieldGroup,
  PasswordFieldInput,
  PasswordFieldToggle,
} from "@/registry/ui/password-field";

export default function PasswordFieldDemo() {
  return (
    <PasswordField>
      <PasswordFieldGroup>
        <PasswordFieldInput
          aria-label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
        />
        <PasswordFieldToggle />
      </PasswordFieldGroup>
    </PasswordField>
  );
}
