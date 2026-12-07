import type { ButtonHTMLAttributes } from 'react';

export type Variant = 'primary' | 'secondary' | 'ghost' | 'blue' | 'danger';
// Full class names must appear literally so Tailwind's scanner keeps them (never build "btn-" + variant).
const CLASSES: Record<Variant, string> = {
  primary: 'btn btn-primary', secondary: 'btn btn-secondary', ghost: 'btn btn-ghost', blue: 'btn btn-blue', danger: 'btn btn-danger',
};
export const buttonClasses = (variant: Variant = 'primary') => CLASSES[variant];

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={`${buttonClasses(variant)} ${className}`} {...props} />;
}
