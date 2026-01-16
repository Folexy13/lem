import React, { useEffect, useRef, useState } from 'react';
import videojs from 'video.js';
import 'video.js/dist/video-js.css';
import Player from 'video.js/dist/types/player';

interface VideoPlayerProps {
  src: string;
  poster?: string;
  onProgress?: (watchedSeconds: number, totalSeconds: number) => void;
  onEnded?: () => void;
  autoplay?: boolean;
  controls?: boolean;
  className?: string;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  poster,
  onProgress,
  onEnded,
  autoplay = false,
  controls = true,
  className = '',
}) => {
  const videoRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Player | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Make sure Video.js player is only initialized once
    if (!playerRef.current && videoRef.current) {
      const videoElement = document.createElement('video-js');
      videoElement.classList.add('vjs-big-play-centered');
      videoRef.current.appendChild(videoElement);

      const player = (playerRef.current = videojs(videoElement, {
        autoplay,
        controls,
        responsive: true,
        fluid: true,
        playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2],
        controlBar: {
          volumePanel: {
            inline: false,
          },
          pictureInPictureToggle: true,
        },
        sources: [
          {
            src,
            type: 'video/mp4',
          },
        ],
        poster,
      }));

      // Track progress
      let progressInterval: number | undefined;
      player.on('play', () => {
        progressInterval = window.setInterval(() => {
          if (onProgress && player) {
            const currentTime = player.currentTime() || 0;
            const duration = player.duration() || 0;
            onProgress(Math.floor(currentTime), Math.floor(duration));
          }
        }, 5000); // Update every 5 seconds
      });

      player.on('pause', () => {
        if (progressInterval) {
          clearInterval(progressInterval);
        }
      });

      player.on('ended', () => {
        if (progressInterval) {
          clearInterval(progressInterval);
        }
        if (onEnded) {
          onEnded();
        }
        // Final progress update
        if (onProgress && player) {
          const duration = player.duration() || 0;
          onProgress(Math.floor(duration), Math.floor(duration));
        }
      });

      player.ready(() => {
        setIsReady(true);
      });

      return () => {
        if (progressInterval) {
          clearInterval(progressInterval);
        }
      };
    }
  }, [src, poster, autoplay, controls, onProgress, onEnded]);

  // Dispose the Video.js player when the component unmounts
  useEffect(() => {
    const player = playerRef.current;

    return () => {
      if (player && !player.isDisposed()) {
        player.dispose();
        playerRef.current = null;
      }
    };
  }, []);

  // Update source when it changes
  useEffect(() => {
    const player = playerRef.current;
    if (player && isReady) {
      player.src({ src, type: 'video/mp4' });
      if (poster) {
        player.poster(poster);
      }
    }
  }, [src, poster, isReady]);

  return (
    <div data-vjs-player className={className}>
      <div ref={videoRef} />
    </div>
  );
};

export default VideoPlayer;