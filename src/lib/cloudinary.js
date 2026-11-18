const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

/**
 * Cloudinary তে ফাইল আপলোড করার ফাংশন
 * @param {File} file - আপলোড করার ফাইল
 * @param {Function} onProgress - প্রোগ্রেস ট্র্যাক করার কলব্যাক
 * @param {string} folder - Cloudinary ফোল্ডারের নাম (যেমন: 'dda/profile', 'dda/posts')
 * @param {string} resourceType - 'image', 'video', বা 'auto'
 */
export async function uploadToCloudinary(file, onProgress, folder = 'dda/general', resourceType = 'image') {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error('Cloudinary config missing. Check .env.local file.');
  }

  if (!file) {
    throw new Error('No file provided for upload.');
  }

  const url = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', folder); // ✅ ডাইনামিক ফোল্ডার

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);

    // ✅ প্রোগ্রেস ট্র্যাকিং
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        const percent = Math.round((e.loaded / e.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          
          // ✅ secure_url না পেলে url ফলব্যাক
          const finalUrl = data.secure_url || data.url;
          if (!finalUrl) throw new Error('No URL returned from Cloudinary');

          resolve({
            url: finalUrl,
            publicId: data.public_id,
            type: data.resource_type,
            width: data.width,
            height: data.height,
            format: data.format,
          });
        } catch (e) {
          console.error('Parse error:', e);
          reject(new Error('Failed to parse Cloudinary response'));
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.error?.message || `Upload failed with status ${xhr.status}`));
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(formData);
  });
}

/**
 * একাধিক ফাইল আপলোড করার ফাংশন
 */
export async function uploadMultipleFiles(files, onProgress, folder = 'dda/posts') {
  const results = [];
  const total = files.length;

  for (let i = 0; i < total; i++) {
    const file = files[i];
    const isVideo = file.type.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';

    // ✅ সঠিক ফোল্ডার ও রিসোর্স টাইপ পাস করা হচ্ছে
    const result = await uploadToCloudinary(
      file, 
      (p) => {
        if (onProgress) {
          const overall = Math.round((i * 100 + p) / total);
          onProgress(overall, i, total);
        }
      }, 
      folder, 
      resourceType
    );
    results.push(result);
  }

  return results;
}