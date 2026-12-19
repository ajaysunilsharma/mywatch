/**
 * Client-side wristshot compressor + lazy-loaded AI watch image helper.
 * - Automatically resizes & compresses oversized JPEG/PNG/WebP photos (> 4.5MB
 *   or > 1800px) using HTML5 Canvas so phone photos never fail the 5MB limit.
 * - TensorFlow.js + MobileNet only download when a user selects an image file.
 * - Uncertain AI matches show a soft warning instead of hard-blocking real
 *   wristshots (e.g., close-up digital watches).
 */
let modelPromise = null;

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const COMPRESS_TRIGGER_BYTES = 4.2 * 1024 * 1024;
const MAX_DIMENSION = 1600;
const MAX_RAW_INPUT_BYTES = 25 * 1024 * 1024;

const WATCH_KEYWORDS = [
  'watch', 'clock', 'timepiece', 'stopwatch', 'dial',
  'analog', 'digital', 'strap', 'bracelet', 'buckle',
  'timer', 'chronometer', 'compass', 'gauge', 'speedometer', 'odometer',
];

export const loadModel = async () => {
  if (!modelPromise) {
    modelPromise = Promise.all([
      import('@tensorflow/tfjs'),
      import('@tensorflow-models/mobilenet'),
    ]).then(([, mobilenet]) => mobilenet.load());
  }
  return modelPromise;
};

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function compressImageIfNeeded(file) {
  if (file.size <= COMPRESS_TRIGGER_BYTES) {
    return { file, note: null };
  }

  return new Promise((resolve, reject) => {
    const srcUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        let { naturalWidth: w, naturalHeight: h } = img;
        const scale = Math.min(1, MAX_DIMENSION / Math.max(w, h));
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        let blob = null;
        for (const quality of [0.85, 0.72, 0.58, 0.45]) {
          blob = await canvasToBlob(canvas, 'image/jpeg', quality);
          if (blob && blob.size <= MAX_UPLOAD_BYTES) break;
        }

        // If still > 5MB, shrink dimensions once more
        if (blob && blob.size > MAX_UPLOAD_BYTES) {
          canvas.width = Math.max(1, Math.round(w * 0.7));
          canvas.height = Math.max(1, Math.round(h * 0.7));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          blob = await canvasToBlob(canvas, 'image/jpeg', 0.72);
        }

        URL.revokeObjectURL(srcUrl);

        if (!blob || blob.size > MAX_UPLOAD_BYTES) {
          reject(new Error('Could not compress image under 5MB. Please try a smaller photo.'));
          return;
        }

        const baseName = (file.name || 'wristshot').replace(/\.[^.]+$/, '');
        const compressedFile = new File([blob], `${baseName}.jpg`, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        const oldMb = (file.size / (1024 * 1024)).toFixed(1);
        const newMb = (compressedFile.size / (1024 * 1024)).toFixed(1);
        resolve({
          file: compressedFile,
          note: `Auto-resized photo from ${oldMb}MB to ${newMb}MB for fast upload.`,
        });
      } catch (err) {
        URL.revokeObjectURL(srcUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(srcUrl);
      reject(new Error('Could not read image file'));
    };
    img.src = srcUrl;
  });
}

export const validateWatchImage = async (rawFile) => {
  if (!rawFile) return { isValid: false, error: 'No file provided' };

  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes((rawFile.type || '').toLowerCase())) {
    return { isValid: false, error: 'Only JPEG, PNG, and WebP images are allowed' };
  }

  if (rawFile.size > MAX_RAW_INPUT_BYTES) {
    return { isValid: false, error: 'Image is too large (max 25MB before auto-resize).' };
  }

  let file = rawFile;
  let compressionNote = null;
  try {
    const compressed = await compressImageIfNeeded(rawFile);
    file = compressed.file;
    compressionNote = compressed.note;
  } catch (err) {
    return { isValid: false, error: err.message || 'Could not process image file.' };
  }

  const previewUrl = URL.createObjectURL(file);

  try {
    const model = await loadModel();
    return await new Promise((resolve) => {
      const img = new Image();
      img.src = previewUrl;
      img.crossOrigin = 'anonymous';

      img.onload = async () => {
        try {
          const predictions = await model.classify(img, 10);
          const isWatch = predictions.some((p) =>
            WATCH_KEYWORDS.some((kw) => p.className.toLowerCase().includes(kw))
          );

          if (isWatch) {
            resolve({ isValid: true, file, previewUrl, warning: compressionNote });
          } else {
            const aiWarn = `Quick checker wasn't sure this is a watch (saw "${predictions[0]?.className || 'unknown'}"), so please double-check before posting.`;
            resolve({
              isValid: true,
              file,
              previewUrl,
              warning: compressionNote ? `${compressionNote} ${aiWarn}` : aiWarn,
            });
          }
        } catch {
          resolve({ isValid: true, file, previewUrl, warning: compressionNote });
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(previewUrl);
        resolve({ isValid: false, error: 'Could not read image file' });
      };
    });
  } catch {
    return { isValid: true, file, previewUrl, warning: compressionNote };
  }
};
