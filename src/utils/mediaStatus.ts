import { useEffect, useState } from 'react';

export interface MediaManifest {
  loaded: boolean;
  photos: Set<string>;
  backPhotos: Set<string>;
  videos: Set<string>;
}

const KNOWN_DEFAULT_MANIFEST: MediaManifest = {
  loaded: false,
  photos: new Set(['te-hp-muesli-fruits', 'te-hp-muesli-dark-choco']),
  backPhotos: new Set(),
  videos: new Set(['te-hp-muesli-fruits', 'te-hp-muesli-dark-choco']),
};

export function parseMediaManifestFiles(payload: {
  products?: string[];
  videos?: string[];
}): MediaManifest {
  const photos = new Set<string>();
  const backPhotos = new Set<string>();
  const videos = new Set<string>();

  for (const file of payload.products ?? []) {
    if (file.endsWith('-back.jpg')) {
      backPhotos.add(file.slice(0, -'-back.jpg'.length));
    } else if (file.endsWith('.jpg')) {
      photos.add(file.slice(0, -'.jpg'.length));
    }
  }

  for (const file of payload.videos ?? []) {
    if (file.endsWith('.mp4')) {
      videos.add(file.slice(0, -'.mp4'.length));
    }
  }

  return { loaded: true, photos, backPhotos, videos };
}

export function useMediaManifest(): MediaManifest {
  const [manifest, setManifest] = useState<MediaManifest>(KNOWN_DEFAULT_MANIFEST);

  useEffect(() => {
    let active = true;
    fetch('/api/media-manifest')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('No manifest'))))
      .then((data: { products?: string[]; videos?: string[] }) => {
        if (active) {
          setManifest(parseMediaManifestFiles(data));
        }
      })
      .catch(() => {
        if (active) {
          setManifest({
            loaded: true,
            photos: new Set(KNOWN_DEFAULT_MANIFEST.photos),
            backPhotos: new Set(),
            videos: new Set(KNOWN_DEFAULT_MANIFEST.videos),
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return manifest;
}
