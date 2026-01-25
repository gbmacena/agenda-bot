import React, { useState, useMemo, useEffect } from "react";
import { Input } from "@/components/ui/input";

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function PhoneInput({
  value,
  onChange,
  placeholder = "+55 11 99999-9999",
  className,
}: PhoneInputProps) {
  const [displayValue, setDisplayValue] = useState("");

  const formatPhoneNumber = (rawValue: string): string => {
    if (!rawValue) return "";

    const digits = rawValue.replace(/\D/g, "");

    if (digits.length === 0) return "";
    if (digits.length <= 2) return `+${digits}`;
    if (digits.length <= 4) return `+${digits.slice(0, 2)} (${digits.slice(2)}`;

    if (digits.length === 12) {
      return `+${digits.slice(0, 2)} (${digits.slice(2, 4)}) ${digits.slice(4, 8)}-${digits.slice(8, 12)}`;
    } else if (digits.length === 13) {
      return `+${digits.slice(0, 2)} (${digits.slice(2, 4)}) ${digits.slice(4, 9)}-${digits.slice(9, 13)}`;
    } else {
      return `+${digits.slice(0, 2)} (${digits.slice(2, 4)}) ${digits.slice(4, 8)}-${digits.slice(8, 12)}`;
    }
  };

  const formattedValue = useMemo(() => formatPhoneNumber(value), [value]);

  useEffect(() => {
    setDisplayValue(formattedValue);
  }, [formattedValue]);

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
    ];

    if (allowedKeys.includes(e.key)) return;

    if (e.ctrlKey && ["a", "c", "v", "x", "z"].includes(e.key.toLowerCase()))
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
      className={className}
      maxLength={19}
    />
  );
}
