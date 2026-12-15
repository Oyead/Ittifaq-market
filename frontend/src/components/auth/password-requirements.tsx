import { Check } from "lucide-react";

export const PASSWORD_PATTERN = /^(?=.{8,}$)(?=.*[A-Z])(?=.*\d).*$/;

export function isPasswordValid(password: string): boolean {
  return PASSWORD_PATTERN.test(password);
}

type PasswordRequirementsProps = {
  password: string;
};

export function PasswordRequirements({ password }: PasswordRequirementsProps) {
  const rules = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "At least 1 uppercase letter", met: /[A-Z]/.test(password) },
    { label: "At least 1 number", met: /\d/.test(password) },
  ];

  return (
    <ul aria-live="polite" className="mt-2 space-y-1">
      {rules.map((rule) => (
        <li
          className={`flex items-center gap-2 text-xs ${
            rule.met ? "text-success" : "text-ink-soft"
          }`}
          key={rule.label}
        >
          <span
            className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
              rule.met ? "border-success bg-success/10" : "border-line"
            }`}
          >
            {rule.met ? (
              <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />
            ) : null}
          </span>
          {rule.label}
        </li>
      ))}
    </ul>
  );
}
