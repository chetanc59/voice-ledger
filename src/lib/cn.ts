export type ClassValue = string | false | null | undefined;

/** Joins truthy class names: `cn('a', cond && 'b', className)`. */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(' ');
}
