import { TextField } from "@kobalte/core/text-field";
import { omit, Show } from "solid-js";

export interface InputProps {
  label?: string;
  description?: string;
  error?: string;
  placeholder?: string;
  value?: string;
  onInput?: (value: string) => void;
  onChange?: (value: string) => void;
  type?: "text" | "email" | "tel" | "url" | "password";
  disabled?: boolean;
  required?: boolean;
  class?: string;
  inputClass?: string;
}

export function Input(props: InputProps) {
  const others = omit(
    props,
    "label",
    "description",
    "error",
    "placeholder",
    "value",
    "onInput",
    "onChange",
    "type",
    "disabled",
    "required",
    "class",
    "inputClass",
  );

  return (
    <TextField
      class={`flex flex-col gap-1.5 ${props.class || ""}`}
      value={props.value}
      onChange={props.onChange}
      disabled={props.disabled}
      validationState={props.error ? "invalid" : "valid"}
    >
      <Show when={props.label}>
        <TextField.Label class="font-mono text-xs uppercase tracking-wider text-stone">
          {props.label}
          {props.required && <span class="text-accent ml-0.5">*</span>}
        </TextField.Label>
      </Show>

      <TextField.Input
        type={props.type || "text"}
        placeholder={props.placeholder}
        onInput={(e) => props.onInput?.(e.currentTarget.value)}
        class={`w-full px-3 py-2 bg-paper border border-border rounded-lg font-body text-ink
          placeholder:text-stone/50
          focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent
          disabled:bg-surface disabled:text-stone disabled:cursor-not-allowed
          transition-colors duration-150
          ${props.error ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}
          ${props.inputClass || ""}`}
        {...others}
      />

      <Show when={props.description && !props.error}>
        <TextField.Description class="text-xs text-stone">
          {props.description}
        </TextField.Description>
      </Show>

      <Show when={props.error}>
        <TextField.ErrorMessage class="text-xs text-red-600">{props.error}</TextField.ErrorMessage>
      </Show>
    </TextField>
  );
}
