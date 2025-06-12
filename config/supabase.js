const { createClient } = require('@supabase/supabase-js');
const { v4: uuidv4 } = require('uuid');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Upload images to a private Supabase bucket and return long-lived signed URLs
 * @param {Array|Object} files - Single or multiple image files
 * @param {string} bucketName - Supabase bucket name
 * @returns {Promise<Array<string>>} Array of signed URLs
 */
const uploadToSupabase = async (files, bucketName) => {
  if (!Array.isArray(files)) files = [files];
  const uploadedUrls = [];

  for (const file of files) {
    const ext = file.originalname.split('.').pop();
    const uniqueName = `${uuidv4()}.${ext}`;
    const filePath = `${uniqueName}`;

    // Upload to Supabase
    const { error: uploadError } = await supabase
      .storage
      .from(bucketName)
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload failed:', uploadError);
      throw new Error('Image upload failed');
    }

    // Generate signed URL with long expiration (10 years = 315360000 seconds)
    const { data, error: urlError } = await supabase
      .storage
      .from(bucketName)
      .createSignedUrl(filePath, 315360000); // 10 years

    if (urlError || !data?.signedUrl) {
      console.error('Signed URL error:', urlError);
      throw new Error('Failed to generate signed URL');
    }

    uploadedUrls.push(data.signedUrl);
  }

  return uploadedUrls;
};

module.exports = { uploadToSupabase };
