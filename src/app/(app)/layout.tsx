import { Banner } from '@/components/ui/banner'
import { BannerProviderClient } from '@/components/ui/banner-provider'
import { BottomTabsWrapper } from '@/components/ui/bottom-tabs-wrapper'
import { requireMember } from '@/lib/session'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireMember()

  return (
    <BannerProviderClient>
      <div className="mx-auto min-h-screen max-w-[430px] bg-white">
        <Banner />
        <main className="pb-16">{children}</main>
        <BottomTabsWrapper />
      </div>
    </BannerProviderClient>
  )
}
