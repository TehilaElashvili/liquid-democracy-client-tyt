import axios from 'axios'

export const serverUrl = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:8080'

// withCredentials שולח את עוגיית ההתחברות. קוד האתר לא יכול לקרוא אותה.
export const server = axios.create({
  baseURL: serverUrl,
  timeout: 5000,
  withCredentials: true,
})

export function errorMessage(error) {
  if (!error.response) return 'אין חיבור לשרת. ודאו שהוא פועל ונסו שוב.'
  return error.response.data?.message ?? 'משהו השתבש. נסו שוב.'
}
