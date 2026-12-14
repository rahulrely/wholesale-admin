"use client";

import { OTPInput, REGEXP_ONLY_DIGITS, type OTPInputProps } from "input-otp";
import { cn } from "cn";

type InputOTPProps = Omit<OTPInputProps, "children" | "render"> & {
  className?: string;
};

export function InputOTP({ className, ...props }: InputOTPProps) {
  return (
    <OTPInput
      containerClassName={cn("flex items-center", className)}
      pattern={REGEXP_ONLY_DIGITS}
      render={({ slots }) => (
        <div data-slot="input-otp" className="flex items-center gap-2">
          {slots.map((slot, index) => (
            <div
              key={index}
              data-slot="input-otp-slot"
              data-active={slot.isActive}
              className={cn(
                "relative flex size-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-lg font-medium text-slate-900 shadow-sm transition-[color,box-shadow]",
                slot.isActive && "z-10 border-indigo-500 ring-4 ring-indigo-100",
              )}
            >
              {slot.char}
              {slot.hasFakeCaret && (
                <span className="pointer-events-none absolute inset-y-2 left-1/2 w-px -translate-x-1/2 animate-caret-blink bg-slate-900" />
              )}
            </div>
          ))}
        </div>
      )}
      {...props}
    />
  );
}
