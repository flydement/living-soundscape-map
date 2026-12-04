export type ToastTone = 'info' | 'success' | 'error';

export function showToast(message: string, tone: ToastTone = 'info'): void {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const el = document.createElement('div');
  el.className = `toast toast-${tone}`;
  el.textContent = message;
  container.appendChild(el);

  window.setTimeout(() => {
    el.classList.add('is-leaving');
    window.setTimeout(() => el.remove(), 220);
  }, 2600);
}
