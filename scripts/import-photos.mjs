import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const ROOT_DIR = path.join(__dirname, '..')
const SOURCE_DIR = path.join(ROOT_DIR, 'foto-blur')
const OUTPUT_DIR = path.join(ROOT_DIR, 'public', 'tour')
const THUMB_DIR = path.join(OUTPUT_DIR, 'thumbs')
const GENERATED_FILE = path.join(ROOT_DIR, 'src', 'data', 'scenes.generated.json')

const MAX_WIDTH = 2560
const THUMB_WIDTH = 400
const QUALITY = 82

// Ensure output directories exist
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true })
}
if (!fs.existsSync(THUMB_DIR)) {
  fs.mkdirSync(THUMB_DIR, { recursive: true })
}

// Photo file extensions (case insensitive)
const PHOTO_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']

// Check if source directory exists
if (!fs.existsSync(SOURCE_DIR)) {
  console.error(`Error: Source directory "${SOURCE_DIR}" not found.`)
  console.error('Please create a "foto-blur" folder with blurred photos (license plates and faces blurred).')
  console.error('Do not use "foto-asli" as it contains unblurred original photos.')
  process.exit(1)
}

// Generate ID from filename
function generateId(filename) {
  const baseName = path.basename(filename, path.extname(filename))
  // Convert to lowercase
  let id = baseName.toLowerCase()
  // Replace & with - (separator)
  id = id.replace(/&/g, '-')
  // Replace ( and ) with -
  id = id.replace(/[()]/g, '-')
  // Replace __ with -
  id = id.replace(/__/g, '-')
  // Replace _ with -
  id = id.replace(/_/g, '-')
  // Remove special characters except hyphen
  id = id.replace(/[^a-z0-9-]/g, '')
  // Remove consecutive hyphens
  id = id.replace(/-+/g, '-')
  // Remove leading/trailing hyphens
  id = id.replace(/^-+|-+$/g, '')
  return id
}

// Generate display name from filename
function generateDisplayName(filename) {
  const baseName = path.basename(filename, path.extname(filename))
  
  // Helper to split by either __ or &
  const splitSeparator = (str) => str.replace(/__|&/g, '|||').split('|||')
  
  // Rule 1: Gd_Penghubung_E3__E12 or Gd Penghubung E3 & E12 → "Gedung Penghubung E3 / E12"
  if (baseName.startsWith('Gd_Penghubung_') || baseName.startsWith('Gd Penghubung ')) {
    const parts = splitSeparator(baseName.replace(/Gd[_ ]Penghubung[_ ]/, ''))
    return `Gedung Penghubung ${parts.join(' / ')}`
  }
  
  // Rule 2: Gd_Parkir__Arah_Masuk_Motor or Gd Parkir & Arah Masuk Motor → "Gedung Parkir (Arah Masuk Motor)"
  if (baseName.startsWith('Gd_Parkir__') || baseName.startsWith('Gd Parkir &')) {
    const suffix = baseName.replace(/Gd[_ ]Parkir[_ ](__|&)/, '').replace(/_/g, ' ')
    return `Gedung Parkir (${suffix})`
  }
  
  // Rule 3: Gd_PKM → "Pusat Kegiatan Mahasiswa"
  if (baseName === 'Gd_PKM' || baseName === 'Gd PKM') {
    return 'Pusat Kegiatan Mahasiswa'
  }
  
  // Rule 4: Gd_Magister → "Gedung Magister"
  if (baseName === 'Gd_Magister' || baseName === 'Gd Magister') {
    return 'Gedung Magister'
  }
  
  // Rule 5: Gd_E10_2 or Gd E10 (2) → "Gedung E10 (2)"
  const numberedBuilding = baseName.match(/^Gd[_ ]([A-Z]\d+)[ _](\d+)$/)
  if (numberedBuilding) {
    return `Gedung ${numberedBuilding[1]} (${numberedBuilding[2]})`
  }
  
  // Rule 5b: Gd E10 (2) with parentheses
  const numberedBuildingParen = baseName.match(/^Gd[_ ]([A-Z]\d+)[ _]\((\d+)\)$/)
  if (numberedBuildingParen) {
    return `Gedung ${numberedBuildingParen[1]} (${numberedBuildingParen[2]})`
  }
  
  // Rule 6: Gd_X → "Gedung X" (for Dekanat, E1-E12)
  const buildingMatch = baseName.match(/^Gd[_ ]([A-Z]\d+|Dekanat)$/)
  if (buildingMatch) {
    return `Gedung ${buildingMatch[1]}`
  }
  
  // Rule 7: Masjid__Arah_Dekanat or Masjid & Arah Dekanat → "Masjid (Arah Dekanat)"
  if (baseName.startsWith('Masjid__') || baseName.startsWith('Masjid &')) {
    const suffix = baseName.replace(/Masjid[_ ](__|&)/, '').replace(/_/g, ' ')
    return `Masjid (${suffix})`
  }
  
  // Rule 8: Persimpangan_Gd_E7__Gd_E8 or Persimpangan Gd E7 & Gd E8 → "Persimpangan E7 / E8"
  if (baseName.startsWith('Persimpangan_') || baseName.startsWith('Persimpangan ')) {
    const parts = splitSeparator(baseName.replace(/Persimpangan[_ ]/, '').replace(/Gd[_ ]/g, ''))
    return `Persimpangan ${parts.join(' / ')}`
  }
  
  // Rule 9: Tikungan_Arah_Gd_E8__E9 or Tikungan Arah Gd E8 & E9 → "Tikungan Menuju E8 / E9"
  if (baseName.startsWith('Tikungan_Arah_') || baseName.startsWith('Tikungan Arah ')) {
    const parts = splitSeparator(baseName.replace(/Tikungan[_ ]Arah[_ ]/, '').replace(/Gd[_ ]/g, ''))
    return `Tikungan Menuju ${parts.join(' / ')}`
  }
  
  // Rule 10: Tembusan_Keluar_Motor or Tembusan Keluar Motor → "Tembusan Keluar Motor"
  if (baseName.startsWith('Tembusan_') || baseName.startsWith('Tembusan ')) {
    return baseName.replace(/Tembusan[_ ]/, 'Tembusan ').replace(/_/g, ' ')
  }
  
  // Rule 11: Arah_Gd_X or Arah Gd X → "Menuju Gedung X"
  if (baseName.startsWith('Arah_Gd_') || baseName.startsWith('Arah Gd ')) {
    const suffix = baseName.replace(/Arah[_ ]Gd[_ ]/, '').replace(/(__|&)/g, ' / ').replace(/_/g, ' ')
    return `Menuju Gedung ${suffix}`
  }
  
  // Rule 12: Arah_Gd_X__Y or Arah Gd X & Y → "Menuju X / Y"
  const doubleBuilding = baseName.match(/^Arah[_ ]Gd[_ ]([A-Z]\d+)(__|&)([A-Z]\d+)$/)
  if (doubleBuilding) {
    return `Menuju ${doubleBuilding[1]} / ${doubleBuilding[3]}`
  }
  
  // Rule 13: Arah_Gd_Dekanat_2 or Arah Gd Dekanat (2) → "Menuju Dekanat (2)"
  const numberedBuildingArah = baseName.match(/^Arah[_ ]Gd[_ ]([A-Z]\d+|Dekanat)[ _](\d+)$/)
  if (numberedBuildingArah) {
    return `Menuju ${numberedBuildingArah[1]} (${numberedBuildingArah[2]})`
  }
  
  // Rule 13b: Arah Gd Dekanat (2) with parentheses
  const numberedBuildingArahParen = baseName.match(/^Arah[_ ]Gd[_ ]([A-Z]\d+|Dekanat)[ _]\((\d+)\)$/)
  if (numberedBuildingArahParen) {
    return `Menuju ${numberedBuildingArahParen[1]} (${numberedBuildingArahParen[2]})`
  }
  
  // Rule 14: Arah_Keluar_Motor or Arah Keluar Motor → "Jalur Keluar Motor"
  if (baseName === 'Arah_Keluar_Motor' || baseName === 'Arah Keluar Motor') {
    return 'Jalur Keluar Motor'
  }
  
  // Rule 15: Arah_Keluar_Motor_E10 or Arah Keluar Motor E10 → "Jalur Keluar Motor (E10)"
  const keluarMotorMatch = baseName.match(/^Arah[_ ]Keluar[_ ]Motor[_ ]([A-Z]\d+)$/)
  if (keluarMotorMatch) {
    return `Jalur Keluar Motor (${keluarMotorMatch[1]})`
  }
  
  // Rule 16: Arah_Masuk_Mobil__Keluar_Motor or Arah Masuk Mobil & Keluar Motor → "Jalur Masuk Mobil / Keluar Motor"
  if ((baseName.startsWith('Arah_') && baseName.includes('__')) || (baseName.startsWith('Arah ') && baseName.includes('&'))) {
    const parts = splitSeparator(baseName.replace(/Arah[_ ]/, ''))
    return `Jalur ${parts.map(p => p.replace(/_/g, ' ')).join(' / ')}`
  }
  
  // Rule 17: Arah Dari Pintu Masuk → "Jalan Menanjak dari Pintu Masuk"
  if (baseName === 'Arah Dari Pintu Masuk') {
    return 'Jalan Menanjak dari Pintu Masuk'
  }
  
  // Rule 18: Gapura_FT_Depan or Gapura FT Depan → "Gapura Fakultas Teknik"
  if (baseName === 'Gapura_FT_Depan' || baseName === 'Gapura FT Depan') {
    return 'Gapura Fakultas Teknik'
  }
  
  // Rule 19: Area_Parkir_depan_E8 or Area Parkir depan E8 → "Area Parkir Depan E8"
  if (baseName.startsWith('Area_Parkir_') || baseName.startsWith('Area Parkir ')) {
    return baseName.replace(/Area[_ ]Parkir[_ ]/, 'Area Parkir ').replace(/_/g, ' ')
  }
  
  // Default: replace underscores and & with spaces, preserve as-is for manual review
  return baseName.replace(/[_&]/g, ' ')
}

// Generate group from filename
function generateGroup(filename) {
  const baseName = path.basename(filename, path.extname(filename))
  
  // Rule: Gapura, Masuk, Pintu_Masuk → "Gerbang & Akses"
  if (baseName.includes('Gapura') || baseName.includes('Masuk') || baseName.includes('Pintu_Masuk')) {
    return 'Gerbang & Akses'
  }
  
  // Rule: Arah_, Persimpangan, Tikungan, Tembusan → "Jalur & Arah"
  if (baseName.startsWith('Arah_') || baseName.startsWith('Arah ') || 
      baseName.includes('Persimpangan') || baseName.includes('Tikungan') || 
      baseName.includes('Tembusan')) {
    return 'Jalur & Arah'
  }
  
  // Rule: Gd_PKM, Masjid → "Fasilitas"
  if (baseName === 'Gd_PKM' || baseName === 'Gd PKM' || baseName.startsWith('Masjid')) {
    return 'Fasilitas'
  }
  
  // Rule: contains Parkir → "Parkir"
  if (baseName.includes('Parkir')) {
    return 'Parkir'
  }
  
  // Rule: Gd_ (others) → "Gedung"
  if (baseName.startsWith('Gd_') || baseName.startsWith('Gd ')) {
    return 'Gedung'
  }
  
  // Default
  return 'Lainnya'
}

// Read all photo files
const photoFiles = fs.readdirSync(SOURCE_DIR)
  .filter(file => PHOTO_EXTENSIONS.includes(path.extname(file).toLowerCase()))
  .sort()

if (photoFiles.length === 0) {
  console.error(`No photo files found in "${SOURCE_DIR}"`)
  process.exit(1)
}

console.log(`Found ${photoFiles.length} photo files`)

// Track used IDs to handle duplicates
const usedIds = new Map()

// Process each photo
const scenes = []
const needsManualReview = []

for (const file of photoFiles) {
  const filePath = path.join(SOURCE_DIR, file)
  
  // Generate ID, handle duplicates
  let id = generateId(file)
  let suffix = 0
  while (usedIds.has(id)) {
    suffix++
    id = `${generateId(file)}-${suffix}`
  }
  usedIds.set(id, true)
  
  const displayName = generateDisplayName(file)
  const group = generateGroup(file)
  
  // Get original dimensions
  const metadata = await sharp(filePath).metadata()
  const originalWidth = metadata.width
  const originalHeight = metadata.height
  
  // Calculate new dimensions (max 2560px, don't upscale)
  let newWidth = originalWidth
  let newHeight = originalHeight
  if (originalWidth > MAX_WIDTH) {
    newWidth = MAX_WIDTH
    newHeight = Math.round((originalHeight * MAX_WIDTH) / originalWidth)
  }
  
  // Process and save main image
  const outputPath = path.join(OUTPUT_DIR, `${id}.jpg`)
  await sharp(filePath)
    .rotate() // Auto-rotate based on EXIF
    .resize(newWidth, newHeight, {
      fit: 'inside',
      withoutEnlargement: true
    })
    .jpeg({ quality: QUALITY })
    .toFile(outputPath)
  
  // Process and save thumbnail
  const thumbPath = path.join(THUMB_DIR, `${id}.jpg`)
  await sharp(filePath)
    .rotate()
    .resize(THUMB_WIDTH, null, {
      fit: 'inside',
      withoutEnlargement: true
    })
    .jpeg({ quality: QUALITY })
    .toFile(thumbPath)
  
  // Get file sizes
  const _mainSize = fs.statSync(outputPath).size
  const _thumbSize = fs.statSync(thumbPath).size
  
  // Check if name needs manual review
  const isManual = displayName === file.replace(/_/g, ' ').replace(/\.[^/.]+$/, '')
  if (isManual) {
    needsManualReview.push({ file, id, displayName })
  }
  
  scenes.push({
    type: 'photo',
    id,
    name: displayName,
    group,
    description: '',
    image: `/tour/${id}.jpg`,
    thumb: `/tour/thumbs/${id}.jpg`,
    width: newWidth,
    height: newHeight,
    hotspots: []
  })
}

// Generate automatic hotspots
const idToScene = new Map(scenes.map(s => [s.id, s]))

// Helper to find scene by partial ID match
function findSceneById(partialId) {
  const exactMatch = idToScene.get(partialId)
  if (exactMatch) return exactMatch
  
  // Try to find by partial match
  for (const scene of scenes) {
    if (scene.id.includes(partialId) || partialId.includes(scene.id)) {
      return scene
    }
  }
  return null
}

// Auto-connection rules
for (const scene of scenes) {
  const id = scene.id
  const hotspots = []
  
  // Rule: arah-gd-X ↔ gd-X
  const arahToBuilding = id.match(/^arah-gd-([a-z0-9-]+)$/)
  if (arahToBuilding) {
    const buildingId = `gd-${arahToBuilding[1]}`
    const targetScene = findSceneById(buildingId)
    if (targetScene) {
      hotspots.push({
        to: targetScene.id,
        label: targetScene.name,
        x: 50,
        y: 75,
        rotate: 0,
        auto: true
      })
    }
  }
  
  // Rule: arah-gd-X-Y ↔ gd-X and gd-Y
  const arahToTwoBuildings = id.match(/^arah-gd-([a-z0-9]+)-([a-z0-9]+)$/)
  if (arahToTwoBuildings) {
    const building1Id = `gd-${arahToTwoBuildings[1]}`
    const building2Id = `gd-${arahToTwoBuildings[2]}`
    const target1 = findSceneById(building1Id)
    const target2 = findSceneById(building2Id)
    
    if (target1) {
      hotspots.push({
        to: target1.id,
        label: target1.name,
        x: 35,
        y: 75,
        rotate: -15,
        auto: true
      })
    }
    if (target2) {
      hotspots.push({
        to: target2.id,
        label: target2.name,
        x: 65,
        y: 75,
        rotate: 15,
        auto: true
      })
    }
  }
  
  // Rule: persimpangan-gd-e7-gd-e8 ↔ gd-e7 and gd-e8
  const persimpanganMatch = id.match(/^persimpangan-([a-z0-9]+)-([a-z0-9]+)$/)
  if (persimpanganMatch) {
    const target1 = findSceneById(persimpanganMatch[1])
    const target2 = findSceneById(persimpanganMatch[2])
    
    if (target1) {
      hotspots.push({
        to: target1.id,
        label: target1.name,
        x: 35,
        y: 75,
        rotate: -20,
        auto: true
      })
    }
    if (target2) {
      hotspots.push({
        to: target2.id,
        label: target2.name,
        x: 65,
        y: 75,
        rotate: 20,
        auto: true
      })
    }
  }
  
  // Rule: tikungan-arah-gd-e8-e9 ↔ gd-e8 and gd-e9
  const tikunganMatch = id.match(/^tikungan-arah-gd-([a-z0-9]+)-([a-z0-9]+)$/)
  if (tikunganMatch) {
    const target1 = findSceneById(tikunganMatch[1])
    const target2 = findSceneById(tikunganMatch[2])
    
    if (target1) {
      hotspots.push({
        to: target1.id,
        label: target1.name,
        x: 30,
        y: 75,
        rotate: -10,
        auto: true
      })
    }
    if (target2) {
      hotspots.push({
        to: target2.id,
        label: target2.name,
        x: 70,
        y: 75,
        rotate: 10,
        auto: true
      })
    }
  }
  
  // Rule: gd-penghubung-e3-e12 ↔ gd-e3 and gd-e12
  if (id === 'gd-penghubung-e3-e12') {
    const target1 = findSceneById('gd-e3')
    const target2 = findSceneById('gd-e12')
    
    if (target1) {
      hotspots.push({
        to: target1.id,
        label: target1.name,
        x: 30,
        y: 75,
        rotate: -15,
        auto: true
      })
    }
    if (target2) {
      hotspots.push({
        to: target2.id,
        label: target2.name,
        x: 70,
        y: 75,
        rotate: 15,
        auto: true
      })
    }
  }
  
  // Rule: masjid-arah-dekanat ↔ gd-dekanat
  if (id === 'masjid-arah-dekanat') {
    const target = findSceneById('gd-dekanat')
    if (target) {
      hotspots.push({
        to: target.id,
        label: target.name,
        x: 50,
        y: 75,
        rotate: 0,
        auto: true
      })
    }
  }
  
  // Rule: gd-parkir-arah-masuk-motor ↔ arah-masuk-mobil-keluar-motor
  if (id === 'gd-parkir-arah-masuk-motor') {
    const target = findSceneById('arah-masuk-mobil-keluar-motor')
    if (target) {
      hotspots.push({
        to: target.id,
        label: target.name,
        x: 50,
        y: 75,
        rotate: 0,
        auto: true
      })
    }
  }
  
  // Rule: gapura-ft-depan ↔ arah-dari-pintu-masuk ↔ arah-gd-dekanat
  if (id === 'gapura-ft-depan') {
    const target1 = findSceneById('arah-dari-pintu-masuk')
    const target2 = findSceneById('arah-gd-dekanat')
    
    if (target1) {
      hotspots.push({
        to: target1.id,
        label: target1.name,
        x: 35,
        y: 75,
        rotate: -10,
        auto: true
      })
    }
    if (target2) {
      hotspots.push({
        to: target2.id,
        label: target2.name,
        x: 65,
        y: 75,
        rotate: 10,
        auto: true
      })
    }
  }
  
  // Add hotspots to scene
  scene.hotspots = hotspots
}

// Connect isolated scenes to nearest neighbor in order
const orderedScenes = [...scenes].sort((a, b) => a.id.localeCompare(b.id))
for (let i = 0; i < orderedScenes.length; i++) {
  const scene = orderedScenes[i]
  if (scene.hotspots.length === 0) {
    // Connect to previous and next if they exist
    if (i > 0) {
      const prevScene = orderedScenes[i - 1]
      scene.hotspots.push({
        to: prevScene.id,
        label: prevScene.name,
        x: 30,
        y: 75,
        rotate: -15,
        auto: true
      })
    }
    if (i < orderedScenes.length - 1) {
      const nextScene = orderedScenes[i + 1]
      scene.hotspots.push({
        to: nextScene.id,
        label: nextScene.name,
        x: 70,
        y: 75,
        rotate: 15,
        auto: true
      })
    }
  }
}

// Make connections bidirectional
const connections = new Map()
for (const scene of scenes) {
  connections.set(scene.id, new Set(scene.hotspots.map(h => h.to)))
}

for (const scene of scenes) {
  const myConnections = connections.get(scene.id)
  for (const otherScene of scenes) {
    if (otherScene.id === scene.id) continue
    
    const otherConnections = connections.get(otherScene.id)
    if (otherConnections.has(scene.id) && !myConnections.has(otherScene.id)) {
      // Add reverse connection
      const existingHotspot = otherScene.hotspots.find(h => h.to === scene.id)
      scene.hotspots.push({
        to: otherScene.id,
        label: otherScene.name,
        x: 100 - (existingHotspot?.x || 50),
        y: existingHotspot?.y || 75,
        rotate: (existingHotspot?.rotate || 0) + 180,
        auto: true
      })
      myConnections.add(otherScene.id)
    }
  }
}

// Update scenes with bidirectional connections
for (const scene of scenes) {
  const sceneIndex = scenes.findIndex(s => s.id === scene.id)
  scenes[sceneIndex] = scene
}

// Write generated JSON
fs.writeFileSync(GENERATED_FILE, JSON.stringify(scenes, null, 2))

// Print report
console.log('\n=== Photo Import Report ===\n')
console.log('File                                    | ID                    | Name                      | Group           | Original      | Result        | Size    | Hotspots')
console.log('----------------------------------------------------------------------------------------------------------')
for (const scene of scenes) {
  const originalFile = photoFiles.find(f => generateId(f) === scene.id || generateId(f) + '-2' === scene.id) || '?'
  const lowRes = scene.width < 1920 ? ' ⚠️' : ''
  console.log(`${originalFile.substring(0, 38).padEnd(38)} | ${scene.id.padEnd(20)} | ${scene.name.substring(0, 24).padEnd(24)} | ${scene.group.padEnd(14)} | ${scene.width}x${scene.height} | ${THUMB_WIDTH}x${Math.round(scene.height * THUMB_WIDTH / scene.width)} | ${(scene.width * scene.height / 1000000).toFixed(1)}MP${lowRes} | ${scene.hotspots.length}`)
}

if (needsManualReview.length > 0) {
  console.log('\n=== Needs Manual Review ===')
  for (const item of needsManualReview) {
    console.log(`  ${item.file} → "${item.displayName}" (id: ${item.id})`)
  }
}

console.log(`\nGenerated ${scenes.length} scenes`)
console.log(`Output: ${GENERATED_FILE}`)
console.log(`Images: ${OUTPUT_DIR}`)
console.log(`Thumbnails: ${THUMB_DIR}`)
