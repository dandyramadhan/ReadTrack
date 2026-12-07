export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

function extractErrorMessage(data, response) {
  const detail = data?.detail

  if (Array.isArray(detail)) {
    return detail.map((item) => item?.msg || 'Data tidak valid').join(', ')
  }

  if (typeof detail === 'string' && detail) {
    return detail
  }

  if (typeof data?.message === 'string' && data.message) {
    return data.message
  }

  return `Terjadi kesalahan pada server (${response.status})`
}

async function request(path, options = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, options)
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Pastikan backend sedang berjalan.')
  }

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null

  if (!response.ok) {
    const error = new Error(extractErrorMessage(data, response))
    error.status = response.status
    throw error
  }

  return data
}

function jsonRequest(path, method, payload) {
  return request(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  })
}

// ---------------------------------------------------------------------------
// Autentikasi
// ---------------------------------------------------------------------------
export function registerUser(fullName, email, password) {
  return jsonRequest('/register', 'POST', {
    full_name: fullName,
    email,
    password,
  })
}

export function loginUser(email, password) {
  return jsonRequest('/login', 'POST', { email, password })
}

export function loginWithGoogle(accessToken) {
  return jsonRequest('/auth/google', 'POST', { access_token: accessToken })
}

export function updateUserProfile(userId, fullName) {
  return jsonRequest(`/users/${userId}/profile`, 'PUT', {
    full_name: fullName,
  })
}

export function changeUserPassword(
  userId,
  currentPassword,
  newPassword,
  confirmPassword,
) {
  return jsonRequest(`/users/${userId}/password`, 'PUT', {
    current_password: currentPassword,
    new_password: newPassword,
    confirm_password: confirmPassword,
  })
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
export function getDashboard(userId) {
  return request(`/dashboard/${userId}`)
}

// ---------------------------------------------------------------------------
// Buku
// ---------------------------------------------------------------------------
export function getBooks(userId, { search, status, category } = {}) {
  const params = new URLSearchParams()

  if (search?.trim()) {
    params.set('search', search.trim())
  }
  if (status) {
    params.set('status', status)
  }
  if (category) {
    params.set('category', category)
  }

  const query = params.toString()
  return request(`/books/${userId}${query ? `?${query}` : ''}`)
}

export function lookupBookByIsbn(isbn) {
  return request(`/books/isbn/${encodeURIComponent(isbn.trim())}`)
}

export function createBook(formData) {
  return request('/books', {
    method: 'POST',
    body: formData,
  })
}

export function updateBook(bookId, formData) {
  return request(`/books/${bookId}`, {
    method: 'PUT',
    body: formData,
  })
}

export function deleteBook(bookId) {
  return request(`/books/${bookId}`, {
    method: 'DELETE',
  })
}

export function updateBookProgress(bookId, currentPage, notes) {
  return jsonRequest(`/books/${bookId}/progress`, 'PATCH', {
    current_page: currentPage,
    notes: notes || null,
  })
}

export function getBookHistory(bookId) {
  return request(`/books/${bookId}/history`)
}
