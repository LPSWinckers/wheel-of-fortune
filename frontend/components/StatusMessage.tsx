export function StatusMessage({ message, error = false }: { message: string; error?: boolean }) {
  return <div className={`status-message ${error ? "error" : ""}`}>{message}</div>;
}
