export const basicFetchOptions = {
  method: 'GET',
  credentials: 'include',
};

export const deleteOptions = {
  method: 'DELETE',
  credentials: 'include',
};

export const getDeleteOptions = (body) => ({
  method: 'DELETE',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const getPostOptions = (body) => ({
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const getFilePostOptions = (body) => ({
  method: 'POST',
  credentials: 'include',
  body: body,
});

export const getFilePatchOptions = (body) => ({
  method: 'PATCH',
  credentials: 'include',
  body: body,
});

export const getPatchOptions = (body) => ({
  method: 'PATCH',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const fetchHandler = async (url, options = {}) => {
  try {
    const response = await fetch(url, options);

    const { ok, status, headers } = response;
    if (!ok) {
      // Prefer the server's own message (e.g. "Session in progress...")
      let message = `Fetch failed with status - ${status}`;
      try {
        const body = await response.json();
        if (body?.message) message = body.message;
      } catch {
        // Not JSON; keep the generic message
      }
      throw new Error(message, { cause: status });
    }

    const isJson = (headers.get('content-type') || '').includes('application/json');
    const responseData = await (isJson ? response.json() : response.text());

    return [responseData, null];
  } catch (error) {
    console.warn(error);
    return [null, error];
  }
};
