import { formatNumber } from "../lib/format"
import { Stat } from "./Stat"

type PopupStatsProps = {
  works: number
  visits: number
  archived: number
}

export function PopupStats({ works, visits, archived }: PopupStatsProps) {
  return (
    <section className="stats" aria-label="History summary">
      <Stat value={formatNumber(works)} label="Works" />
      <Stat value={formatNumber(visits)} label="Visits" />
      <Stat value={formatNumber(archived)} label="Archived" />
    </section>
  )
}
