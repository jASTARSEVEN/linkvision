import StreamConfiguration from '../StreamConfiguration'

export default function StreamConfigurationExample() {
  return (
    <div className="p-8">
      <StreamConfiguration
        streamId="stream-001"
        onSave={(config) => console.log('Config saved:', config)}
      />
    </div>
  )
}
