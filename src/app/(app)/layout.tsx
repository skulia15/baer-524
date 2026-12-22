import { Banner } from '@/components/ui/banner'
import { BannerProviderClient } from '@/components/ui/banner-provider'
import { BottomTabsWrapper } from '@/components/ui/bottom-tabs-wrapper'
import { requireMember } from '@/lib/session'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireMember()

  return (
    <BannerProviderClient>
      <div className="mx-auto min-h-screen max-w-[430px] bg-white md:max-w-none md:pl-52">
        <Banner />
        {/* On computers pages are a centred column, except those marked `data-wide` */}
        <main className="mx-auto pb-16 md:max-w-2xl md:py-6 has-[[data-wide]]:md:max-w-none has-[[data-wide]]:md:py-0">
          {children}
        </main>
        <BottomTabsWrapper />
      </div>
    </BannerProviderClient>
  )
}
