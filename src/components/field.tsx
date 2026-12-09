import { MaskedInput } from "./controls";
import type { MaskName } from "@/lib/masks";

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
  /** Formata enquanto digita: cpf, phone, code ou username. */
  mask?: MaskName;
};

export function Field({
  label,
  name,
  errors,
  hint,
  mask,
  ...input
}: FieldProps) {
  const invalid = !!errors?.length;
  const describedBy = invalid
    ? `${name}-error`
    : hint
      ? `${name}-hint`
      : undefined;
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      {mask ? (
        <MaskedInput
          id={name}
          name={name}
          mask={mask}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {...input}
          defaultValue={
            input.defaultValue == null ? undefined : String(input.defaultValue)
          }
        />
      ) : (
        <input
          id={name}
          name={name}
          className="field"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {...input}
        />
      )}
      {hint && !invalid && (
        <p id={`${name}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {invalid && (
        <p id={`${name}-error`} className="mt-1 text-sm font-bold text-wine">
          {errors[0]}
        </p>
      )}
    </div>
  );
}
