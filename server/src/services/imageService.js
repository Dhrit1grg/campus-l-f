import { randomUUID } from 'node:crypto';
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

export const uploadDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../uploads');
mkdirSync(uploadDir, { recursive: true });

class LocalImageStorage {
  async saveBuffer(buffer) {
    const id = randomUUID();
    const mainName = `${id}.webp`;
    const thumbName = `${id}-thumb.webp`;

    // sharp().rotate() auto-orients and strips EXIF metadata by default when not calling .withMetadata()
    const mainPipeline = sharp(buffer)
      .rotate()
      .resize({ width: 1280, withoutEnlargement: true })
      .webp({ quality: 82 });
    const { data: mainData, info: mainInfo } = await mainPipeline.toBuffer({
      resolveWithObject: true
    });

    const thumbData = await sharp(buffer)
      .rotate()
      .resize({ width: 320, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer();

    writeFileSync(resolve(uploadDir, mainName), mainData);
    writeFileSync(resolve(uploadDir, thumbName), thumbData);

    return {
      url: `/uploads/${mainName}`,
      thumbUrl: `/uploads/${thumbName}`,
      width: mainInfo.width || 0,
      height: mainInfo.height || 0
    };
  }

  async deleteUrl(url) {
    if (!url) return;
    try {
      unlinkSync(resolve(uploadDir, basename(url)));
    } catch {}
  }
}

export const imageStorage = new LocalImageStorage();

export async function processUploadedPhotos(files = []) {
  const results = [];
  for (const file of files) {
    const saved = await imageStorage.saveBuffer(file.buffer);
    results.push(saved);
  }
  return results;
}

export async function deletePhotoSet(photos = []) {
  for (const p of photos) {
    await imageStorage.deleteUrl(p.url);
    await imageStorage.deleteUrl(p.thumbUrl);
  }
}
