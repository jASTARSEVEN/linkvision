import React, { useEffect, useRef, useState } from 'react'
import * as dashjs from 'dashjs'
import { Play } from 'lucide-react'

interface DashPlayProps {
  thumbnailUrl?: string;
}

const DashPlay: React.FC<DashPlayProps> = ({ thumbnailUrl }) => {
    const videoRef = useRef<HTMLVideoElement | null>(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [showPlayButton, setShowPlayButton] = useState(true)
    const [hasUserInteracted, setHasUserInteracted] = useState(false)

  useEffect(() => {
    if (!videoRef.current) return
    const player = dashjs.MediaPlayer().create()

    player.initialize(videoRef.current, thumbnailUrl, false) // Don't autoplay initially

    player.on(dashjs.MediaPlayer.events.ERROR, (e) => {
      // eslint-disable-next-line no-console
      console.error('DASH error:', e)
    })

    player.on(dashjs.MediaPlayer.events.PLAYBACK_STARTED, () => {
      setIsPlaying(true)
      setShowPlayButton(false)
    })

    player.on(dashjs.MediaPlayer.events.PLAYBACK_PAUSED, () => {
      setIsPlaying(false)
    })

    return () => {
      try {
        player.reset()
      } catch (err) {
        // ignore
      }
    }
  }, [])

  const handlePlayClick = async () => {
    if (!videoRef.current) return

    try {
      setHasUserInteracted(true)
      setShowPlayButton(false)

      // Check if video is already playing to avoid conflicts
      if (!videoRef.current.paused) {
        return
      }

      // Try to play the video
      await videoRef.current.play()
    } catch (error) {
      // Handle specific error types
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          setShowPlayButton(true)
          console.warn('Autoplay blocked - user must click play button')
        } else if (error.name === 'AbortError') {
          // AbortError is common when play() is interrupted by pause()
          // This is usually not a real error, just a race condition
          // No logging needed as this is expected behavior
          // Don't show play button again for AbortError as it's not a real failure
        } else {
          console.error('Playback error:', error)
          // For other errors, show play button again
          setShowPlayButton(true)
        }
      } else {
        console.error('Unknown playback error:', error)
        setShowPlayButton(true)
      }
    }
  }

  const handleVideoClick = () => {
    if (videoRef.current && !isPlaying) {
      handlePlayClick()
    }
  }

                                 
  return (
    <div className="relative">
      <div className="space-y-4" style={{ width: '16rem' }}>
        <div style={{ width: '100%', height: '9rem', backgroundColor: '#000', overflow: 'hidden' }}>
          <video
            ref={videoRef}
            id="remoteVideo"
            preload="metadata"
            playsInline
            controls={!showPlayButton}
            autoPlay
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              backgroundColor: '#000',
              cursor: showPlayButton ? 'pointer' : 'default',
            }}
            onClick={handleVideoClick}
            onLoadedMetadata={() => {
              // Show play button if video loaded but autoplay was blocked
              if (!hasUserInteracted && videoRef.current && videoRef.current.paused) {
                setShowPlayButton(true)
              }
            }}
          />

      {/* {showPlayButton && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <button
            onClick={handlePlayClick}
            className="bg-white/20 hover:bg-white/30 rounded-full p-4 transition-colors group"
            aria-label="Play video"
          >
            <Play className="w-8 h-8 text-white group-hover:scale-110 transition-transform" fill="currentColor" />
          </button>
        </div>
      )} */}
        </div>
      </div>
    </div> 
  );
};

export default DashPlay;
