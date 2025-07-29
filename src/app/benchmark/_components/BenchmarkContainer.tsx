import type { User, BenchmarkData } from '@/types'
import { BenchmarkPresentation } from './BenchmarkPresentation'

interface BenchmarkContainerProps {
  user: User
  benchmarkData: BenchmarkData | null
  regionalRanking: { rank: number; total: number; percentile: number } | null
  month: string
}

export function BenchmarkContainer({
  user,
  benchmarkData,
  regionalRanking,
  month,
}: BenchmarkContainerProps) {
  return (
    <BenchmarkPresentation
      user={user}
      benchmarkData={benchmarkData}
      regionalRanking={regionalRanking}
      month={month}
    />
  )
}