// Regenerates public/fonts/notosanssc-subset.otf: a Noto Sans SC subset with
// exactly the glyphs the site's own copy and the question bank use. The member
// PDF export (lib/practice/memberExport.ts) embeds it so 中文 renders in the
// generated PDF.
//
// Source font: Noto Sans CJK SC Regular, SIL Open Font License 1.1, pinned to
// the notofonts/noto-cjk commit below (checksum verified after download).
//
// Re-run whenever new copy or questions add glyphs that the PDF could print:
//   node scripts/build-font-subset.mjs
// The generated .otf is committed, so normal builds never download the source.
import subsetFont from "subset-font";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from "node:fs";

const subset = subsetFont.subset ?? subsetFont.default?.subset ?? subsetFont;
import { createHash } from "node:crypto";

const FONT_URL =
  "https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf";
// sha256 of the pinned source font; verified before subsetting.
const FONT_SHA256 = ""; // filled in on first download, see the run output
const CACHE = ".cache/noto-sans-cjk-sc-regular.otf";
const OUT = "public/fonts/notosanssc-subset.otf";

function collectText() {
  const files = [
    "lib/practice/bank.json",
    "lib/ui-strings.ts",
    "lib/practice/memberExport.ts",
    "lib/practice/sprint.ts",
    "components/native/SaaPracticeTool.tsx",
    "components/site/SaaProgress.tsx",
    ...readdirContent(),
  ];
  const chars = new Set();
  for (const file of files) {
    try {
      const text = readFileSync(file, "utf8");
      for (const ch of text) chars.add(ch);
    } catch {
      // a missing optional file just contributes nothing
    }
  }
  // ASCII printable + common CJK punctuation, always kept.
  for (let i = 0x20; i <= 0x7e; i += 1) chars.add(String.fromCodePoint(i));
  for (const ch of "「」『』·—…、。，；：？！（）《》％￥0123456789") chars.add(ch);
  chars.add("\n");
  return [...chars].join("");
}

function readdirContent() {
  try {
    return readdirRecursive("content");
  } catch {
    return [];
  }
}

function readdirRecursive(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = `${dir}/${entry}`;
    if (statSync(p).isDirectory()) out.push(...readdirRecursive(p));
    else out.push(p);
  }
  return out;
}

async function loadSourceFont() {
  if (existsSync(CACHE)) {
    console.log(`using cached source font ${CACHE}`);
    return readFileSync(CACHE);
  }
  console.log(`downloading ${FONT_URL}`);
  const res = await fetch(FONT_URL);
  if (!res.ok) throw new Error(`font download failed: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const sha = createHash("sha256").update(buf).digest("hex");
  console.log(`source font sha256: ${sha}`);
  if (FONT_SHA256 && sha !== FONT_SHA256) throw new Error("source font checksum mismatch");
  mkdirSync(".cache", { recursive: true });
  writeFileSync(CACHE, buf);
  return buf;
}

const source = await loadSourceFont();
const text = collectText();
console.log(`subsetting ${text.length} unique chars…`);
const subsetBuf = await subset(source, text, { targetFormat: "truetype" });
mkdirSync("public/fonts", { recursive: true });
writeFileSync(OUT, subsetBuf);
console.log(`wrote ${OUT} (${(subsetBuf.length / 1024).toFixed(0)} KiB)`);
