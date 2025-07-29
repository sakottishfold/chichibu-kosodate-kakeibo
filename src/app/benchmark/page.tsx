import { requireAuth } from '@/lib/auth-server'
import { getBenchmarkData, getRegionalRanking } from '@/lib/benchmark'
import { BenchmarkContainer } from './_components/BenchmarkContainer'

export default async function BenchmarkPage() {
  const { user } = await requireAuth()
  
  // 現在の月のベンチマークデータを取得
  const currentMonth = new Date().toISOString().slice(0, 7) // YYYY-MM形式
  
  const [benchmarkData, regionalRanking] = await Promise.all([
    getBenchmarkData(user.id, currentMonth),
    getRegionalRanking(user.id, currentMonth),
  ])

  return (
    <BenchmarkContainer
      user={user}
      benchmarkData={benchmarkData}
      regionalRanking={regionalRanking}
      month={currentMonth}
    />
  )
}