import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";
import os from "os";

// Bypass Next.js bundler — resolve ffmpeg binary at runtime from node_modules
ffmpeg.setFfmpegPath(path.join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg.exe"));

/**
 * Generate a simple Before → After crossfade MP4 from two image buffers.
 * Uses a simple concat+fade approach that works reliably across all FFmpeg versions.
 */
export async function generateTransitionVideo(
  beforeBuffer: Buffer,
  afterBuffer: Buffer
): Promise<string> {
  const tmpDir = os.tmpdir();
  const id = Date.now();

  const beforePath = path.join(tmpDir, `before_${id}.jpg`);
  const afterPath  = path.join(tmpDir, `after_${id}.jpg`);
  const outputPath = path.join(tmpDir, `transition_${id}.mp4`);

  fs.writeFileSync(beforePath, beforeBuffer);
  fs.writeFileSync(afterPath, afterBuffer);

  return new Promise((resolve, reject) => {
    ffmpeg()
      // Two inputs: same image shown twice, stitched together with a crossfade
      .input(beforePath).inputOptions("-loop 1").inputOptions("-t 3")
      .input(afterPath).inputOptions("-loop 1").inputOptions("-t 3")
      .complexFilter([
        // Scale both to same size
        "[0:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1[v0]",
        "[1:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1[v1]",
        // Fade out before at t=2s, fade in after at t=0
        "[v0]fade=t=out:st=2:d=1[vf0]",
        "[v1]fade=t=in:st=0:d=1[vf1]",
        // Concat
        "[vf0][vf1]concat=n=2:v=1:a=0,format=yuv420p[out]"
      ])
      .outputOptions(["-map [out]", "-t 5", "-movflags +faststart", "-r 25"])
      .output(outputPath)
      .on("end", () => {
        fs.unlink(beforePath, () => {});
        fs.unlink(afterPath,  () => {});
        resolve(outputPath);
      })
      .on("error", (err) => {
        console.error("[FFmpeg] Error:", err.message);
        reject(new Error(`FFmpeg error: ${err.message}`));
      })
      .run();
  });
}
