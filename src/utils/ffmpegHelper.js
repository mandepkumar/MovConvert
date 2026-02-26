import {FFmpegKit, ReturnCode} from 'ffmpeg-kit-react-native';
import RNFS from 'react-native-fs';

/**
 * Convert a .mov file to .mp4 using stream-copy (no re-encoding → zero quality loss).
 * @param {string} inputUri   - local file URI of the .mov file
 * @param {(progress: number) => void} onProgress - called with 0..1 progress
 * @returns {Promise<string>}  - local path of the output .mp4
 */
export async function convertMovToMp4(inputUri, onProgress) {
  // Strip file:// prefix if present
  const inputPath = inputUri.replace('file://', '');
  const fileName = inputPath.split('/').pop().replace(/\.mov$/i, '');
  const outputPath = `${RNFS.CachesDirectoryPath}/${fileName}_${Date.now()}.mp4`;

  // -c:v copy -c:a copy = remux without re-encoding (lossless, fast)
  // -movflags +faststart  = move moov atom to front for streaming
  const command = `-y -i "${inputPath}" -c:v copy -c:a copy -movflags +faststart "${outputPath}"`;

  const session = await FFmpegKit.executeAsync(
    command,
    async completedSession => {
      const returnCode = await completedSession.getReturnCode();
      if (ReturnCode.isSuccess(returnCode)) {
        console.log('[ffmpeg] Conversion complete:', outputPath);
      } else {
        const logs = await completedSession.getLogsAsString();
        console.error('[ffmpeg] Conversion failed:', logs);
      }
    },
    null, // log callback (optional)
    statistics => {
      // statistics.getTime() gives processed duration in ms
      // We use it for rough progress (needs video duration for accurate %)
      if (onProgress) {
        onProgress(statistics);
      }
    },
  );

  const returnCode = await session.getReturnCode();
  if (!ReturnCode.isSuccess(returnCode)) {
    const logs = await session.getLogsAsString();
    throw new Error(`FFmpeg conversion failed: ${logs}`);
  }

  return outputPath;
}

/**
 * Get the duration of a video file in seconds using FFprobe.
 */
export async function getVideoDuration(filePath) {
  const clean = filePath.replace('file://', '');
  return new Promise(resolve => {
    FFmpegKit.execute(
      `-i "${clean}" -show_entries format=duration -v quiet -of csv="p=0"`,
    ).then(async session => {
      const output = await session.getOutput();
      const duration = parseFloat(output);
      resolve(isNaN(duration) ? 0 : duration);
    });
  });
}
