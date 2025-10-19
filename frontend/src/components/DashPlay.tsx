import React, { useEffect, useRef } from 'react'
import * as dashjs from 'dashjs'

interface DashPlayProps {
  thumbnailUrl?: string;
}

const DashPlay: React.FC<DashPlayProps> = ({ thumbnailUrl }) => {
    const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    if (!videoRef.current) return
    const player = dashjs.MediaPlayer().create()
    player.initialize(videoRef.current, thumbnailUrl, true)

    player.on(dashjs.MediaPlayer.events.ERROR, (e) => {
      // eslint-disable-next-line no-console
      console.error('DASH error:', e)
    })

    return () => {
      try {
        player.reset()
      } catch (err) {
        // ignore
      }
    }
  }, [])

  return (
    <section className="flex flex-1 h-full">
      <div className="row relative mt-2 flex-1">
        <div className="relative w-full h-full flex">
          <video
            ref={videoRef}
            id="remoteVideo"
            preload="none"
            autoPlay
            playsInline
            controls
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              backgroundColor: '#000',
            }}
          />
        </div>
      </div> 
    </section>
  );
};

export default DashPlay;
