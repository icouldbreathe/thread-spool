import { z } from "zod";

export const text = z.string().min(1);
export const count = z.int().nonnegative();
export const timestamp = text.refine(
  (value) => Number.isFinite(Date.parse(value)),
  "Invalid timestamp",
);

export type ReadonlyArraySchema<T extends z.ZodType> = z.ZodPipe<
  z.ZodArray<T>,
  z.ZodTransform<readonly z.output<T>[], z.output<T>[]>
>;

/** Preserve readonly types without freezing adapter values at runtime. */
export function readonlyArray<T extends z.ZodType>(item: T): ReadonlyArraySchema<T> {
  return z.array(item).transform((items): readonly z.output<T>[] => items);
}
