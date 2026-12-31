/** Remembers unfinished typing in this browser tab, so a refresh does not lose it. */
export const keep = {
  get<T>(k: string): T | null { try { return JSON.parse(sessionStorage.getItem('starship-' + k) || 'null') } catch { return null } },
  set(k: string, v: unknown) { try { if (v == null) sessionStorage.removeItem('starship-' + k); else sessionStorage.setItem('starship-' + k, JSON.stringify(v)) } catch { /* full or blocked: carry on without it */ } },
}
