import React, { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";

interface PhoneInputProps extends Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange" | "type"
> {
  value: string;
  onChange: (value: string) => void;
}

export function formatPhoneNumber(rawValue: string): string {
  const digits = rawValue.replace(/\D/g, "");

  if (digits.length === 0) return "";
  if (digits.length <= 2) return `+${digits}`;
  if (digits.length <= 4) return `+${digits.slice(0, 2)} (${digits.slice(2)}`;

  const inicio = `+${digits.slice(0, 2)} (${digits.slice(2, 4)}) `;
  const meio = digits.length === 13 ? 9 : 8;
  if (digits.length <= meio) return inicio + digits.slice(4);
  return `${inicio}${digits.slice(4, meio)}-${digits.slice(meio, 13)}`;
}

export function PhoneInput({
  value,
  onChange,
  placeholder = "+55 11 99999-9999",
  ...props
}: PhoneInputProps) {
  const [displayValue, setDisplayValue] = useState("");

  const formattedValue = useMemo(() => formatPhoneNumber(value), [value]);

  // O número mudou: mostra de novo com a máscara
  const [ultimo, setUltimo] = useState("");
  if (formattedValue !== ultimo) {
    setUltimo(formattedValue);
    setDisplayValue(formattedValue);
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;

    const cleanValue = inputValue.replace(/[^\d\s\(\)\-\+]/g, "");

    if (cleanValue.replace(/\D/g, "").length > 13) return;

    setDisplayValue(cleanValue);

    const digitsOnly = cleanValue.replace(/\D/g, "");
    onChange(digitsOnly);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = [
      "Backspace",
      "Delete",
      "Tab",
      "Escape",
      "Enter",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
    ];

    if (allowedKeys.includes(e.key)) return;

    if ((e.ctrlKey || e.metaKey) && ["a", "c", "v", "x", "z"].includes(e.key.toLowerCase()))
      return;

    if (!/\d/.test(e.key)) {
      e.preventDefault();
    }
  };

  return (
    <Input
      type="tel"
      value={displayValue}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      placeholder={placeholder}
      maxLength={19}
      {...props}
    />
  );
}
