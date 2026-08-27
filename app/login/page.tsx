import { GoogleButton } from './google-button'

export default async function LoginPage({
  searchParams,
}: PageProps<'/login'>) {
  const params = await searchParams
  const error = typeof params.error === 'string' ? params.error : undefined
  const next =
    typeof params.next === 'string' && params.next.startsWith('/')
      ? params.next
      : undefined

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold">Physical Attendance</h1>
        <p className="mt-2 text-sm text-gray-500">
          Sign in with your university Google account to continue.
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error === 'auth'
              ? 'Sign-in failed. Please try again.'
              : error}
          </p>
        )}

        <div className="mt-6">
          <GoogleButton next={next} />
        </div>
      </div>
    </main>
  )
}
