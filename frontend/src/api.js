const TOKEN_KEY = 'jkn_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export async function api(path, options = {}) {
  const { method = 'GET', body, ...rest } = options;
  const headers = { Accept: 'application/json', ...(rest.headers || {}) };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, {
    ...rest,
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = { success: false, message: 'Respons server tidak valid.' };
  }
  if (!response.ok || payload.success === false) {
    const error = new Error(payload.message || 'Permintaan gagal.');
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload.data;
}

export const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatMoney = (value) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0));

export const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};
