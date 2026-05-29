/**
 * Helper utilities for working with Google Drive file links.
 * Automatically extracts the File ID from various share URL formats
 * and builds the iframe embed URL.
 */

export const GoogleDriveService = {
  /**
   * Extracts the unique Google Drive File ID from a string, which can be
   * either a raw File ID or any standard Google Drive sharing URL.
   * 
   * Supported formats:
   * - https://drive.google.com/file/d/[FILE_ID]/view?usp=sharing
   * - https://drive.google.com/file/d/[FILE_ID]/preview
   * - https://drive.google.com/open?id=[FILE_ID]
   * - https://docs.google.com/file/d/[FILE_ID]/edit
   * - Raw [FILE_ID] (e.g. 1-J_08Y2lD_d-yWpWjT9x5Z1c05X4B_uA)
   * 
   * @param {string} input - The raw ID or sharing URL.
   * @returns {string|null} The extracted File ID, or null if invalid.
   */
  extractDriveId(input) {
    if (!input) return null;
    input = input.trim();

    // Regular expressions for various Google Drive URL patterns
    const patterns = [
      /\/file\/d\/([a-zA-Z0-9_-]+)/,                // /file/d/[ID]
      /id=([a-zA-Z0-9_-]+)/,                        // ?id=[ID]
      /\/open\?id=([a-zA-Z0-9_-]+)/,                // open?id=[ID]
      /docs\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/ // docs.google.../file/d/[ID]
    ];

    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    // If it doesn't match any URL, check if it looks like a raw ID
    // Google Drive IDs are typically 25 to 50 characters long and contain alphanumeric characters, hyphens, or underscores.
    if (/^[a-zA-Z0-9_-]{25,50}$/.test(input)) {
      return input;
    }

    return null;
  },

  /**
   * Generates the iframe-compatible preview URL for a given Google Drive file.
   * 
   * @param {string} driveId - The Google Drive File ID.
   * @returns {string} The URL to load inside the player iframe.
   */
  getEmbedUrl(driveId) {
    if (!driveId) return "";
    return `https://drive.google.com/file/d/${driveId}/preview`;
  },

  /**
   * Generates a link to open the file directly in Google Drive.
   * 
   * @param {string} driveId - The Google Drive File ID.
   * @returns {string} The direct sharing/viewing URL.
   */
  getViewUrl(driveId) {
    if (!driveId) return "";
    return `https://drive.google.com/file/d/${driveId}/view?usp=sharing`;
  }
};
