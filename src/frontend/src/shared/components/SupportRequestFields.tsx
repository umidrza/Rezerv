import FormField from "./FormField";
import FormInput from "./FormInput";

export const supportRequestFieldClassName =
  "field-control h-11 min-h-11 rounded-lg px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";
export const supportRequestLabelClassName =
  "mb-1 block text-xs leading-4 font-medium text-foreground";

interface SupportRequestIdentityFieldsProps {
  nameId: string;
  emailId: string;
  namePlaceholder?: string;
  emailPlaceholder?: string;
}

export function SupportRequestIdentityFields({
  nameId,
  emailId,
  namePlaceholder,
  emailPlaceholder,
}: SupportRequestIdentityFieldsProps) {
  return (
    <>
      <FormField
        label="Full Name"
        htmlFor={nameId}
        labelClassName={supportRequestLabelClassName}
      >
        <FormInput
          id={nameId}
          name="fullName"
          autoComplete="name"
          placeholder={namePlaceholder}
          required
          className={supportRequestFieldClassName}
        />
      </FormField>
      <FormField
        label="Email Address"
        htmlFor={emailId}
        labelClassName={supportRequestLabelClassName}
      >
        <FormInput
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          placeholder={emailPlaceholder}
          required
          className={supportRequestFieldClassName}
        />
      </FormField>
    </>
  );
}

interface SupportRequestMessageFieldProps {
  id: string;
  rows: number;
  placeholder: string;
}

export function SupportRequestMessageField({
  id,
  rows,
  placeholder,
}: SupportRequestMessageFieldProps) {
  return (
    <FormField
      label="Message"
      htmlFor={id}
      labelClassName={supportRequestLabelClassName}
    >
      <textarea
        id={id}
        name="message"
        rows={rows}
        placeholder={placeholder}
        required
        className="field-control min-h-28 w-full resize-y rounded-lg px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-ring"
      />
    </FormField>
  );
}
