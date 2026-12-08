/** Click-to-copy: any [data-copy] copies its value (or its text), shows a toast and flashes the cursor. */
let toast;
function say(msg) {
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.append(toast);
  }
  toast.textContent = msg;
  toast.classList.remove('is-on');
  void toast.offsetWidth;
  toast.classList.add('is-on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('is-on'), 2200);
}
export const showToast = say;

async function write(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  }
}

export function initCopy() {
  if (document.__copyInit) return;
  document.__copyInit = true;
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-copy]');
    if (!el) return;
    e.preventDefault();
    const text = el.dataset.copy || el.textContent.trim();
    const ok = await write(text);
    say(ok ? `Copied: ${text}` : 'Could not copy — please select and copy it');
    if (ok) dispatchEvent(new CustomEvent('cursor:flash', { detail: 'COPIED ✓' }));
  });
}
