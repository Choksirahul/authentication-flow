import type { DummyItem } from '../types'

export function DataCard({ item }: { item: DummyItem }) {
  return (
    <article className="data-card">
      <span>{item.status}</span>
      <h3>{item.title}</h3>
      <p>{item.description}</p>
    </article>
  )
}
