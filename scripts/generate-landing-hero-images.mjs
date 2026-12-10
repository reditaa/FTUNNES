import { readFile, mkdir } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const ids = [
  "gde1",
  "gde2",
  "gde3",
  "gde4",
  "gde5",
  "gde6",
  "gde7",
  "gde8",
  "gde9",
  "gde10",
  "gde11",
  "gde12",
  "masjid-arahdekanat",
  "gdpkm",
  "gddekanat",
  "gdpenghubunge3-e12",
]
const scenes = JSON.parse(
  await readFile(path.join(root, "src", "data", "scenes.generated.json"), "utf8")
)
const publicTour = path.resolve(root, "public", "tour")
const outputDirectory = path.join(publicTour, "hero")

await mkdir(outputDirectory, { recursive: true })

for (const id of ids) {
  const scene = scenes.find((item) => item.type === "photo" && item.id === id)
  if (!scene) {
    throw new Error(`Missing requested scene "${id}" in scenes.generated.json`)
  }

  const source = path.resolve(root, "public", scene.image.replace(/^\/+/, ""))
  const relativeSource = path.relative(publicTour, source)
  if (relativeSource.startsWith("..") || path.isAbsolute(relativeSource)) {
    throw new Error(`Scene "${id}" source is outside public/tour: ${scene.image}`)
  }

  const result = await sharp(source)
    .rotate()
    .resize({ width: 1280, withoutEnlargement: true })
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(path.join(outputDirectory, `${id}.jpg`))

  console.log(
    `${id}: ${result.width}x${result.height}, ${(result.size / 1024).toFixed(1)} KB`
  )
}
