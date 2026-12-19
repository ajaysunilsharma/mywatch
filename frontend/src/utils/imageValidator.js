/**
 * Lazy-loaded AI watch image helper.
 * TensorFlow.js + MobileNet only download when a user selects an image file.
 *
 * Because MobileNet v1 frequently misclassifies close-up wristshots (e.g.,
 * calling a digital G-Shock square a "safety pin"), we check top-10 classes
 * and treat uncertain results as a soft warning rather than blocking genuine
 * watch photos. Hard validation (MIME type + 5MB size) still runs strictly.
 */
let modelPromise = null;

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

export const validateWatchImage = async (file) => {
  if (!file) return { isValid: false, error: 'No file provided' };

  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes((file.type || '').toLowerCase())) {
    return { isValid: false, error: 'Only JPEG, PNG, and WebP images are allowed' };
  }

  if (file.size > 5 * 1024 * 1024) {
    return { isValid: false, error: 'Image must be less than 5MB' };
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
            resolve({ isValid: true, previewUrl });
          } else {
            // Soft warning instead of hard block so close-up wristshots never get stuck
            resolve({
              isValid: true,
              previewUrl,
              warning: `Note: our quick checker wasn't sure this is a watch (saw "${predictions[0]?.className || 'unknown'}"), so please double-check before posting.`,
            });
          }
        } catch {
          resolve({ isValid: true, previewUrl });
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(previewUrl);
        resolve({ isValid: false, error: 'Could not read image file' });
      };
    });
  } catch {
    return { isValid: true, previewUrl };
  }
};
