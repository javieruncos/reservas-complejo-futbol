export type ActionResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string | Record<string, string[]> };

interface ZodIssueLike {
  path: readonly PropertyKey[];
  message: string;
}

export function formatZodErrors(issues: ZodIssueLike[]): Record<string, string[]> {
  return issues.reduce((acc, issue) => {
    const path = issue.path.join('.') || 'root';
    if (!acc[path]) acc[path] = [];
    acc[path].push(issue.message);
    return acc;
  }, {} as Record<string, string[]>);
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
