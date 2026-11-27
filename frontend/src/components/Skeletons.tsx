export function SkeletonCards({ count = 8 }: { count?: number }) {
  return (
    <div className="masonry" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div className="masonry-item" key={i}>
          <div className="skeleton skeleton-tile" style={{ height: 220 + ((i * 47) % 140) }} />
        </div>
      ))}
    </div>
  )
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 56, marginBottom: 12, borderRadius: 12 }} />
      ))}
    </div>
  )
}
