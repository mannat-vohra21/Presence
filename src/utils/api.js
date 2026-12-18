/* ============================================================
   api() — every call to our backend goes through here.
   Returns a Promise:
     resolves -> the JSON the server sent back
     rejects  -> an Error with the server's message
                 (e.g. "Incorrect email or password.")
   The login cookie is sent automatically (same site).
   ============================================================ */
export async function api(method, url, body) {
  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error('Cannot reach the server. Check your connection.');
  }
  let data = null;
  try { data = await res.json(); } catch (e) { /* empty or non-JSON reply */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || 'Server replied with status ' + res.status);
    err.status = res.status;
    throw err;
  }
  return data;
}

/* Read a chosen file as a data URL ("data:application/pdf;base64,…") — a Promise too. */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}
