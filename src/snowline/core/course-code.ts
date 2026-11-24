// The shape of a Snow Line course code, "6-2026-11-23": the generator version
// and the date. On its own, with no imports, so the routes can check the
// address without loading the game. `courseFromCode` in ./course reads it.

export const COURSE_CODE = /^(\d{1,4})-(\d{4})-(\d{2})-(\d{2})$/

/** A course code from the address, checked for shape only. */
export function parseCourseCode(value: unknown): string | undefined {
  return typeof value === 'string' && COURSE_CODE.test(value) ? value : undefined
}
