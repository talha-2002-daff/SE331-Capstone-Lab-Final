export async function apiRequest(path, method = 'GET', body) {
  try {
    const res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    return {
      status: res.status,
      success: Boolean(data.success),
      message: data.message || 'Unexpected server response',
      data: data.data
    };
  } catch (error) {
    return { status: 0, success: false, message: 'Cannot reach the server. Please try again' };
  }
}
