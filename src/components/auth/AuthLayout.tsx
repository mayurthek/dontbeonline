import type { ReactNode } from 'react'
import { Logo } from '../layout/Logo'

interface AuthLayoutProps {
  eyebrow: string
  title: ReactNode
  intro: string
  children: ReactNode
}

export function AuthLayout({ eyebrow, title, intro, children }: AuthLayoutProps) {
  return (
    <div className="container-page py-8 md:py-14">
      <div className="grid gap-6 md:grid-cols-12 md:gap-10">
        <div className="flex min-h-[300px] flex-col justify-between bg-ink p-7 text-paper md:col-span-5 md:min-h-[560px] md:p-10">
          <Logo inverted />
          <div className="my-10">
            <p className="label mb-4 text-paper/40">{eyebrow}</p>
            <h1 className="font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95] font-medium tracking-[-0.04em]">
              {title}
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-6 text-paper/60">{intro}</p>
          </div>
          <p className="font-mono text-[10px] leading-5 tracking-[0.12em] text-paper/35 uppercase">
            Open the website.
            <br />
            Find something. Get out there.
          </p>
        </div>

        <div className="flex flex-col justify-center md:col-span-6 md:col-start-7">
          <div className="mx-auto w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  )
}
