import { redirect } from 'next/navigation'

// Everything hangs off /dashboard, which routes by auth + role.
export default function Home() {
  redirect('/dashboard')
}
