import { Scene } from 'phaser';

/**
 * Utility class for extracting unique colors from Phaser textures
 */
export class TextureColorExtractor {
    /**
     * Private helper method to get pixel data from a texture frame
     * @param scene - The Phaser scene
     * @param texture - The texture key (string) or Phaser.Textures.Texture object
     * @param frame - Optional frame name or index for sprite atlases
     * @returns Uint8ClampedArray of pixel data or null if error
     */
    private static getPixelData(
        scene: Scene,
        texture: string | Phaser.Textures.Texture,
        frame?: string | number
    ): Uint8ClampedArray | null {
        // Get the texture object if a key was provided
        const textureObj = typeof texture === 'string' 
            ? scene.textures.get(texture) 
            : texture;

        if (!textureObj || textureObj.key === '__MISSING') {
            console.error('TextureColorExtractor: Invalid texture provided');
            return null;
        }

        // Get the frame to extract colors from
        const frameObj = frame !== undefined
            ? textureObj.get(frame)
            : textureObj.get(0); // Default to first frame

        if (!frameObj) {
            console.error('TextureColorExtractor: Invalid frame provided');
            return null;
        }

        // Create a temporary canvas to read pixel data
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', { willReadFrequently: true });

        if (!context) {
            console.error('TextureColorExtractor: Failed to get canvas context');
            return null;
        }

        // Set canvas dimensions to match the frame
        canvas.width = frameObj.width;
        canvas.height = frameObj.height;

        // Get the source image
        const sourceImage = frameObj.source.image as HTMLImageElement | HTMLCanvasElement;

        // Draw the specific frame onto our canvas
        context.drawImage(
            sourceImage,
            frameObj.cutX,
            frameObj.cutY,
            frameObj.cutWidth,
            frameObj.cutHeight,
            0,
            0,
            frameObj.width,
            frameObj.height
        );

        // Get pixel data
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        return imageData.data;
    }

    /**
     * Extracts unique colors from a texture or texture frame
     * @param scene - The Phaser scene
     * @param texture - The texture key (string) or Phaser.Textures.Texture object
     * @param frame - Optional frame name or index for sprite atlases
     * @returns Array of unique color values as hexadecimal numbers
     */
    static getUniqueColors(
        scene: Scene,
        texture: string | Phaser.Textures.Texture,
        frame?: string | number
    ): number[] {
        const pixels = TextureColorExtractor.getPixelData(scene, texture, frame);
        
        if (!pixels) {
            return [];
        }

        // Use a Set to track unique colors
        const uniqueColors = new Set<number>();

        // Iterate through pixels (RGBA format, 4 values per pixel)
        for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            const a = pixels[i + 3];

            // Skip fully transparent pixels
            if (a === 0) {
                continue;
            }

            // Convert RGB to hexadecimal color value
            const color = (r << 16) | (g << 8) | b;
            uniqueColors.add(color);
        }

        // Convert Set to Array and return
        return Array.from(uniqueColors);
    }

    /**
     * Extracts unique colors from a texture and returns them as hex strings
     * @param scene - The Phaser scene
     * @param texture - The texture key (string) or Phaser.Textures.Texture object
     * @param frame - Optional frame name or index for sprite atlases
     * @returns Array of unique color values as hex strings (e.g., "#ff0000")
     */
    static getUniqueColorsAsHex(
        scene: Scene,
        texture: string | Phaser.Textures.Texture,
        frame?: string | number
    ): string[] {
        const colors = TextureColorExtractor.getUniqueColors(scene, texture, frame);
        return colors.map(color => {
            const hex = color.toString(16).padStart(6, '0');
            return `#${hex}`;
        });
    }

    /**
     * Extracts unique colors from a texture with their alpha values
     * @param scene - The Phaser scene
     * @param texture - The texture key (string) or Phaser.Textures.Texture object
     * @param frame - Optional frame name or index for sprite atlases
     * @returns Array of unique RGBA color values as objects
     */
    static getUniqueColorsWithAlpha(
        scene: Scene,
        texture: string | Phaser.Textures.Texture,
        frame?: string | number
    ): Array<{ r: number; g: number; b: number; a: number; hex: string }> {
        const pixels = TextureColorExtractor.getPixelData(scene, texture, frame);
        
        if (!pixels) {
            return [];
        }

        // Use a Map to track unique RGBA colors
        const uniqueColors = new Map<string, { r: number; g: number; b: number; a: number; hex: string }>();

        // Iterate through pixels (RGBA format, 4 values per pixel)
        for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            const a = pixels[i + 3];

            // Create a unique key for this RGBA combination
            const key = `${r},${g},${b},${a}`;

            if (!uniqueColors.has(key)) {
                const hex = ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
                uniqueColors.set(key, {
                    r,
                    g,
                    b,
                    a,
                    hex: `#${hex}`
                });
            }
        }

        // Convert Map values to Array and return
        return Array.from(uniqueColors.values());
    }
}
