/**
 * Lazy-loaded AI watch image verifier.
 * TensorFlow.js + MobileNet are ONLY fetched when a user actually chooses a file
 * to upload — keeping the initial ApexDial leaderboard bundle tiny and fast.
 */
let modelPromise = null;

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
          const predictions = await model.classify(img);
          const isWatch = predictions.some((p) =>
            ['watch', 'clock', 'timepiece', 'stopwatch', 'dial', 'analog', 'digital', 'strap', 'bracelet'].some((kw) =>
              p.className.toLowerCase().includes(kw)
            )
          );

          if (isWatch) {
            resolve({ isValid: true, previewUrl });
          } else {
            URL.revokeObjectURL(previewUrl);
            resolve({
              isValid: false,
              error: `That doesn't appear to be a watch (detected: ${predictions[0]?.className || 'unknown'}).`,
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
    // Graceful fallback if AI model cannot be loaded offline
    return { isValid: true, previewUrl };
  }
};
