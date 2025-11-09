import { Scene } from 'phaser';

/**
 * Utility class for recoloring Phaser textures
 */
export class TextureRecolorer {
    /**
     * Private helper method to get pixel data from a texture frame
     * @param scene - The Phaser scene
     * @param texture - The texture key (string) or Phaser.Textures.Texture object
     * @param frame - Optional frame name or index for sprite atlases
     * @returns Object containing pixel data and dimensions, or null if error
     */
    private static getPixelData(
        scene: Scene,
        texture: string | Phaser.Textures.Texture,
        frame?: string | number
    ): { data: Uint8ClampedArray; width: number; height: number } | null {
        // Get the texture object if a key was provided
        const textureObj = typeof texture === 'string' 
            ? scene.textures.get(texture) 
            : texture;

        if (!textureObj || textureObj.key === '__MISSING') {
            console.error('TextureRecolorer: Invalid texture provided');
            return null;
        }

        // Get the frame to recolor
        const frameObj = frame !== undefined
            ? textureObj.get(frame)
            : textureObj.get(0); // Default to first frame

        if (!frameObj) {
            console.error('TextureRecolorer: Invalid frame provided');
            return null;
        }

        // Create a temporary canvas to read pixel data
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', { willReadFrequently: true });

        if (!context) {
            console.error('TextureRecolorer: Failed to get canvas context');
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
        return {
            data: imageData.data,
            width: canvas.width,
            height: canvas.height
        };
    }

    /**
     * Recolors a texture by replacing colors according to a color map
     * @param scene - The Phaser scene
     * @param texture - The texture key (string) or Phaser.Textures.Texture object
     * @param colorMap - Map of original colors (as hex numbers) to replacement colors (as hex numbers)
     * @param frame - Optional frame name or index for sprite atlases
     * @param newTextureKey - The key to save the recolored texture under
     * @returns The newly created texture, or null if error
     */
    static recolorTexture(
        scene: Scene,
        texture: string | Phaser.Textures.Texture,
        colorMap: Map<number, number>,
        frame?: string | number,
        newTextureKey?: string
    ): Phaser.Textures.Texture | null {
        const pixelInfo = TextureRecolorer.getPixelData(scene, texture, frame);
        
        if (!pixelInfo) {
            return null;
        }

        const { data, width, height } = pixelInfo;

        // Create a new canvas for the recolored image
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        if (!context) {
            console.error('TextureRecolorer: Failed to get canvas context for recolored texture');
            return null;
        }

        canvas.width = width;
        canvas.height = height;

        // Create new image data
        const newImageData = context.createImageData(width, height);
        const newData = newImageData.data;

        // Iterate through pixels and apply color mapping
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];

            // Convert RGB to hexadecimal color value
            const color = (r << 16) | (g << 8) | b;

            // Check if this color should be replaced
            if (colorMap.has(color)) {
                const newColor = colorMap.get(color)!;
                newData[i] = (newColor >> 16) & 0xFF;     // R
                newData[i + 1] = (newColor >> 8) & 0xFF;  // G
                newData[i + 2] = newColor & 0xFF;         // B
                newData[i + 3] = a;                       // Keep original alpha
            } else {
                // Keep original color
                newData[i] = r;
                newData[i + 1] = g;
                newData[i + 2] = b;
                newData[i + 3] = a;
            }
        }

        // Put the new image data on the canvas
        context.putImageData(newImageData, 0, 0);

        // Generate a texture key if not provided
        const textureKey = newTextureKey || `${typeof texture === 'string' ? texture : texture.key}_recolored`;

        // Add the canvas as a new texture
        const newTexture = scene.textures.addCanvas(textureKey, canvas);

        return newTexture;
    }

    /**
     * Recolors a texture using hex string color map (convenience method)
     * @param scene - The Phaser scene
     * @param texture - The texture key (string) or Phaser.Textures.Texture object
     * @param colorMap - Map of original colors (as hex strings) to replacement colors (as hex strings)
     * @param frame - Optional frame name or index for sprite atlases
     * @param newTextureKey - The key to save the recolored texture under
     * @returns The newly created texture, or null if error
     */
    static recolorTextureHex(
        scene: Scene,
        texture: string | Phaser.Textures.Texture,
        colorMap: Map<string, string>,
        frame?: string | number,
        newTextureKey?: string
    ): Phaser.Textures.Texture | null {
        // Convert hex strings to numbers
        const numericColorMap = new Map<number, number>();
        colorMap.forEach((newColor, oldColor) => {
            const oldColorNum = parseInt(oldColor.replace('#', ''), 16);
            const newColorNum = parseInt(newColor.replace('#', ''), 16);
            numericColorMap.set(oldColorNum, newColorNum);
        });

        return TextureRecolorer.recolorTexture(scene, texture, numericColorMap, frame, newTextureKey);
    }
}
