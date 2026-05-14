# AuraCanvas

AuraCanvas is a React + Vite mood board that uses Cloudinary for uploads, optimized delivery, and real-time visual transformations.

## Features

- Upload images with the Cloudinary Upload Widget using an unsigned preset
- Browse images in responsive room-based boards
- Apply live `original`, `grayscale`, and `sepia` mood filters
- Deliver every image with Cloudinary automatic format and quality optimization
- Persist board state in local storage so the canvas survives refreshes

## Setup

1. Install dependencies if needed:

```bash
npm install
```

2. Create or update `.env`:

```bash
VITE_CLOUDINARY_CLOUD_NAME=dijlps1bh
VITE_CLOUDINARY_UPLOAD_PRESET=your_unsigned_preset
```

3. Start the app:

```bash
npm run dev
```

## Cloudinary Notes

- `VITE_CLOUDINARY_CLOUD_NAME` is required for image delivery.
- `VITE_CLOUDINARY_UPLOAD_PRESET` is required for uploads.
- The upload preset must be unsigned.

## Roadmap Ideas

- Enable auto-tagging in the upload pipeline and surface returned tags in the gallery
- Save boards to a backend instead of local storage
- Add room creation, deletion, and sharing
