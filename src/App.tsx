import { useEffect, useMemo, useState } from 'react';
import { AdvancedImage, lazyload, placeholder } from '@cloudinary/react';
import { format, quality } from '@cloudinary/url-gen/actions/delivery';
import { pad } from '@cloudinary/url-gen/actions/resize';
import { grayscale, sepia } from '@cloudinary/url-gen/actions/effect';
import { auto } from '@cloudinary/url-gen/qualifiers/format';
import { auto as autoQuality } from '@cloudinary/url-gen/qualifiers/quality';
import { cld, uploadPreset } from './cloudinary/config';
import { UploadWidget } from './cloudinary/UploadWidget';
import type { CloudinaryUploadResult } from './cloudinary/UploadWidget';
import './App.css';

type MoodFilter = 'original' | 'grayscale' | 'sepia';

interface BoardImage {
  id: string;
  publicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  uploadedAt: string;
  tags: string[];
  accentColor?: string;
}

interface Room {
  id: string;
  name: string;
  description: string;
  images: BoardImage[];
}

const STORAGE_KEY = 'auracanvas-board-state';
const hasUploadPreset = Boolean(uploadPreset);

const starterRooms: Room[] = [
  {
    id: 'focus',
    name: 'Focus',
    description: 'Clean structure, forward motion, and sharp intent for deep work.',
    images: [
      createStarterImage('samples/landscapes/nature-mountains', 1600, 1067, 'Focus', '#7fa6c7'),
      createStarterImage('samples/ecommerce/shoes', 1200, 900, 'Productivity', '#d57b62'),
      createStarterImage('samples/animals/cat', 1200, 800, 'Pause', '#8f7f75'),
    ],
  },
  {
    id: 'zen',
    name: 'Zen',
    description: 'Soft energy, breathing room, and a slower visual rhythm.',
    images: [
      createStarterImage('samples/sea-turtle', 1181, 709, 'Calm', '#679ea3'),
      createStarterImage('samples/landscapes/girl-urban-view', 1200, 800, 'Reflection', '#8b6f92'),
      createStarterImage('samples/landscapes/beach-boat', 1280, 853, 'Stillness', '#c79d5d'),
    ],
  },
];

function createStarterImage(
  publicId: string,
  width: number,
  height: number,
  tag: string,
  accentColor: string,
): BoardImage {
  return {
    id: publicId,
    publicId,
    secureUrl: cld.image(publicId).toURL(),
    width,
    height,
    format: 'jpg',
    bytes: 0,
    uploadedAt: new Date('2026-05-14T00:00:00.000Z').toISOString(),
    tags: [tag],
    accentColor,
  };
}

function loadRooms(): Room[] {
  const stored = window.localStorage.getItem(STORAGE_KEY);

  if (!stored) {
    return starterRooms;
  }

  try {
    const parsed = JSON.parse(stored) as Room[];

    if (!Array.isArray(parsed) || parsed.length === 0) {
      return starterRooms;
    }

    return parsed;
  } catch {
    return starterRooms;
  }
}

function deriveAccentColor(result: CloudinaryUploadResult): string | undefined {
  const rawColor =
    result.colors?.[0]?.[0] ??
    result.predominant?.google?.[0]?.[0] ??
    result.predominant?.background?.[0] ??
    result.predominant?.foreground?.[0];

  return typeof rawColor === 'string' ? rawColor : undefined;
}

function toBoardImage(result: CloudinaryUploadResult): BoardImage {
  return {
    id: `${result.public_id}-${result.version ?? Date.now()}`,
    publicId: result.public_id,
    secureUrl: result.secure_url,
    width: result.width,
    height: result.height,
    format: result.format,
    bytes: result.bytes,
    uploadedAt: result.created_at,
    tags: result.tags ?? [],
    accentColor: deriveAccentColor(result),
  };
}

function buildMoodImage(publicId: string, mood: MoodFilter) {
  const image = cld
    .image(publicId)
    .resize(pad().width(900).height(1200).background('auto:border'))
    .delivery(format(auto()))
    .delivery(quality(autoQuality()));

  if (mood === 'grayscale') {
    image.effect(grayscale());
  }

  if (mood === 'sepia') {
    image.effect(sepia());
  }

  return image;
}

function formatBytes(bytes: number) {
  if (!bytes) {
    return 'Optimized by Cloudinary';
  }

  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(size >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function App() {
  const [rooms, setRooms] = useState<Room[]>(() => loadRooms());
  const [activeRoomId, setActiveRoomId] = useState<string>(() => loadRooms()[0]?.id ?? 'focus');
  const [mood, setMood] = useState<MoodFilter>('original');
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
  }, [rooms]);

  const activeRoom = useMemo(
    () => rooms.find((room) => room.id === activeRoomId) ?? rooms[0],
    [activeRoomId, rooms],
  );

  const latestImage = activeRoom?.images[0];
  const accentColor = latestImage?.accentColor ?? '#f4b860';
  const totalImages = rooms.reduce((sum, room) => sum + room.images.length, 0);

  const handleUploadSuccess = (result: CloudinaryUploadResult) => {
    const nextImage = toBoardImage(result);

    setRooms((currentRooms) =>
      currentRooms.map((room) =>
        room.id === activeRoomId
          ? { ...room, images: [nextImage, ...room.images] }
          : room,
      ),
    );

    setUploadNotice(`Added "${result.public_id}" to ${activeRoom?.name ?? 'your board'}.`);
  };

  const handleUploadError = (error: Error) => {
    setUploadNotice(error.message);
  };

  return (
    <div className="app-shell" style={{ ['--accent' as string]: accentColor }}>
      <main className="app">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">AuraCanvas</p>
            <h1>A visual mood and intent board built around Cloudinary.</h1>
            <p className="hero-text">
              Curate a board that feels like a private gallery, upload media in seconds,
              and retint the whole atmosphere live with Cloudinary transformations.
            </p>

            <div className="hero-actions">
              {hasUploadPreset ? (
                <UploadWidget
                  onUploadSuccess={handleUploadSuccess}
                  onUploadError={handleUploadError}
                  buttonText="Add to My Vibe"
                  className="cta-button"
                />
              ) : (
                <div className="setup-card">
                  <strong>Uploads are one step away.</strong>
                  <span>
                    Add an unsigned preset to `VITE_CLOUDINARY_UPLOAD_PRESET` to enable the
                    widget.
                  </span>
                </div>
              )}

              <div className="hero-stats">
                <div>
                  <span className="stat-value">{totalImages}</span>
                  <span className="stat-label">images</span>
                </div>
                <div>
                  <span className="stat-value">{rooms.length}</span>
                  <span className="stat-label">rooms</span>
                </div>
                <div>
                  <span className="stat-value">{mood}</span>
                  <span className="stat-label">mood filter</span>
                </div>
              </div>
            </div>

            {uploadNotice && <p className="upload-notice">{uploadNotice}</p>}
          </div>

          <aside className="hero-panel">
            <p className="panel-label">Live Atmosphere</p>
            <h2>{activeRoom?.name}</h2>
            <p>{activeRoom?.description}</p>
            <div className="swatch-row">
              <span className="swatch" />
              <span>{latestImage?.accentColor ?? 'Cloudinary-derived color accent'}</span>
            </div>
          </aside>
        </section>

        <section className="controls">
          <div className="room-switcher">
            {rooms.map((room) => (
              <button
                key={room.id}
                type="button"
                className={room.id === activeRoomId ? 'chip active' : 'chip'}
                onClick={() => setActiveRoomId(room.id)}
              >
                {room.name}
              </button>
            ))}
          </div>

          <div className="mood-switcher" aria-label="Mood Filter">
            {(['original', 'grayscale', 'sepia'] as MoodFilter[]).map((option) => (
              <button
                key={option}
                type="button"
                className={option === mood ? 'chip active' : 'chip'}
                onClick={() => setMood(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </section>

        <section className="gallery-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Responsive Gallery</p>
              <h2>{activeRoom?.name} board</h2>
            </div>
            <p className="section-note">
              Every image is delivered with `f_auto` and `q_auto`, then mood-shifted in real
              time.
            </p>
          </div>

          <div className="masonry-grid">
            {activeRoom?.images.map((image) => {
              const displayImage = buildMoodImage(image.publicId, mood);
              const aspectRatio = image.width && image.height ? image.width / image.height : 0.82;

              return (
                <article
                  key={image.id}
                  className="masonry-card"
                  style={{ ['--card-ratio' as string]: `${aspectRatio}` }}
                >
                  <AdvancedImage
                    cldImg={displayImage}
                    plugins={[placeholder({ mode: 'blur' }), lazyload()]}
                    alt={image.tags[0] ? `${image.tags[0]} inspiration` : 'Mood board image'}
                    className="gallery-image"
                  />

                  <div className="card-overlay">
                    <div>
                      <p className="card-title">{image.tags[0] ?? 'Fresh upload'}</p>
                      <p className="card-meta">{image.publicId}</p>
                    </div>
                    <div className="pill-row">
                      <span className="pill">{image.format.toUpperCase()}</span>
                      <span className="pill">{formatBytes(image.bytes)}</span>
                    </div>
                  </div>

                  {image.tags.length > 1 && (
                    <div className="tag-row">
                      {image.tags.slice(1, 4).map((tag) => (
                        <span key={tag} className="tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
