import StreamCard from '../StreamCard'

export default function StreamCardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
      <StreamCard
        id="stream-001"
        title="Main Event Camera"
        status="live"
        hasAudio={true}
        onPlay={() => console.log('Play clicked')}
        onConfigure={() => console.log('Configure clicked')}
      />
      <StreamCard
        id="stream-002"
        title="Backup Feed"
        status="offline"
        hasAudio={false}
      />
    </div>
  )
}
