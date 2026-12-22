import { loginError } from '@/lib/sign-in'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { authLinkClass } from '../auth-card'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Innskráning' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>
}) {
  const { error, next } = await searchParams

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <div className="relative min-h-[45vh] lg:min-h-screen">
        <Image
          src="/cover.jpg"
          alt=""
          fill
          preload
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
        {/* Gradient scrim — visible on mobile, subtle on desktop */}
        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/20 to-transparent lg:bg-linear-to-r lg:from-transparent lg:to-black/10" />
        <div className="absolute bottom-6 left-6 lg:bottom-10 lg:left-10">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white drop-shadow lg:text-4xl">
            Bær 524
          </h1>
          <p className="mt-1 text-sm text-white drop-shadow">Bæjardagatal</p>
        </div>
      </div>

      <div className="flex items-center justify-center bg-stone-50 px-6 py-12 lg:py-0">
        <div className="w-full max-w-sm">
          <h2 className="mb-6 text-xl font-semibold text-stone-900">Skrá inn</h2>
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
            <LoginForm next={next} initialError={error && loginError(error)} />
          </div>
          <Link href="/personuvernd" className={`mt-4 ${authLinkClass}`}>
            Persónuvernd
          </Link>
        </div>
      </div>
    </div>
  )
}
