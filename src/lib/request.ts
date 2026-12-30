export async function request<T>(url: string, data?: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    cache: 'no-store',
    ...(data
      ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }
      : {})
  });
  if (response.status === 403) throw new Error('Session expired. Open the staff demo again.');
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || 'Please try again.');
  return value;
}
export const issue = (error: unknown) =>
  error instanceof Error ? error.message : 'Connection interrupted. Please try again.';
