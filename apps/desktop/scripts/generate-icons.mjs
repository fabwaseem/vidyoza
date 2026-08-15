import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";
import pngToIco from "png-to-ico";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const desktopRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(desktopRoot, "../..");
const svgPath = path.join(desktopRoot, "resources", "logo.svg");

async function generateIcons() {
  console.log("🎨 [Icons] Reading master SVG logo from:", svgPath);

  if (!fs.existsSync(svgPath)) {
    throw new Error(`Master SVG logo not found at ${svgPath}`);
  }

  const svgBuffer = fs.readFileSync(svgPath);

  // Targets
  const sizes = [16, 24, 32, 48, 64, 128, 256, 512, 1024];
  const tempPngs = [];

  const outDir = path.join(desktopRoot, "resources");
  const rendererPublicDir = path.join(desktopRoot, "src", "renderer", "public");
  const webPublicDir = path.join(repoRoot, "apps", "web", "public");

  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(rendererPublicDir, { recursive: true });
  if (fs.existsSync(path.dirname(webPublicDir))) {
    fs.mkdirSync(webPublicDir, { recursive: true });
  }

  console.log("⚡ [Icons] Generating multi-size PNG renders with Sharp...");
  for (const size of sizes) {
    const pngBuffer = await sharp(svgBuffer)
      .resize(size, size, { fit: "contain" })
      .png({ quality: 100 })
      .toBuffer();

    const tempFile = path.join(outDir, `icon-${size}.png`);
    fs.writeFileSync(tempFile, pngBuffer);
    tempPngs.push(tempFile);
    console.log(`  ✓ Generated ${size}x${size} icon`);
  }

  // Generate multi-resolution Windows .ico (16, 24, 32, 48, 64, 128, 256)
  console.log("📦 [Icons] Building multi-resolution Windows icon.ico...");
  const icoInputs = [16, 24, 32, 48, 64, 128, 256].map((s) =>
    path.join(outDir, `icon-${s}.png`),
  );

  const icoBuffer = await pngToIco(icoInputs);
  const destIco = path.join(outDir, "icon.ico");
  fs.writeFileSync(destIco, icoBuffer);
  console.log("  ✓ Created:", destIco);

  // Main primary 512x512 icon.png
  const dest512 = path.join(outDir, "icon.png");
  fs.copyFileSync(path.join(outDir, "icon-512.png"), dest512);

  // Copy to renderer public
  fs.copyFileSync(destIco, path.join(rendererPublicDir, "favicon.ico"));
  fs.copyFileSync(svgPath, path.join(rendererPublicDir, "favicon.svg"));
  fs.copyFileSync(dest512, path.join(rendererPublicDir, "logo.png"));

  // Copy to web public if exists
  if (fs.existsSync(webPublicDir)) {
    fs.copyFileSync(destIco, path.join(webPublicDir, "favicon.ico"));
    fs.copyFileSync(svgPath, path.join(webPublicDir, "favicon.svg"));
    fs.copyFileSync(path.join(outDir, "icon-256.png"), path.join(webPublicDir, "apple-touch-icon.png"));
  }

  console.log("🎉 [Icons] All desktop & web application icons generated successfully!");
}

generateIcons().catch((err) => {
  console.error("❌ [Icons] Generation failed:", err);
  process.exit(1);
});
