# Panoramic Images

## Current Status
The panoramic images in `public/panoramas/` are placeholder images (not true equirectangular 360° panoramas). They serve as functional placeholders for the 360° tour feature.

## Required for Production
For production use, replace the placeholder images with actual equirectangular 360° panoramic images:

### Image Specifications
- **Format**: JPEG
- **Resolution**: 4096x2048 (2:1 aspect ratio)
- **Quality**: ~80%
- **File Size**: Under 2MB per image
- **Projection**: Equirectangular

### Required Images
1. `lobby.jpg` - Lobby panorama
2. `ruang-kelas.jpg` - Classroom panorama
3. `perpustakaan.jpg` - Library panorama
4. `gedung-utama.jpg` - Main building panorama

### Sources for Free Equirectangular Panoramas
- **Poly Haven**: https://polyhaven.com/ (search for "equirectangular")
- **Wikimedia Commons**: https://commons.wikimedia.org/ (search for "equirectangular 360 panorama")
- **Flickr**: Search for "equirectangular" with appropriate licenses

### License Notes
When using images from these sources:
1. Check the license (prefer CC0, CC BY, or similar permissive licenses)
2. Attribute the source and author as required by the license
3. Ensure commercial use is allowed if needed

### Image Processing
If images need conversion:
- Use tools like Hugin, Photoshop, or online converters
- Ensure proper equirectangular projection
- Maintain 2:1 aspect ratio
- Optimize file size for web delivery

## Thumbnails
Thumbnails are located in `public/images/` and are already configured for the scene list panel.
