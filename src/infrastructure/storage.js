export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('frame.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
export function write(key, data) {
  try {
    localStorage.setItem('frame.' + key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
