import StreamStatusBadge from '../StreamStatusBadge'

export default function StreamStatusBadgeExample() {
  return (
    <div className="flex gap-2 flex-wrap">
      <StreamStatusBadge status="live" />
      <StreamStatusBadge status="online" />
      <StreamStatusBadge status="offline" />
      <StreamStatusBadge status="error" />
      <StreamStatusBadge status="buffering" />
    </div>
  )
}
