import { Scene } from "phaser";
import { RowData } from "./RowData";

/**
 * Manages a dynamic texture that can have other textures added to it at runtime.
 * 
 * This allows you to consolidate many smaller textures into a single larger texture,
 * improving rendering performance by reducing texture swaps. If you're using small
 * textures you may be able fit them all into a single dynamic texture. At the least
 * you should make sprites which are on the same layer together use the same dynamic
 * texture since they will be next to each other on the display list.
 * 
 * It doesn't tightly pack textures, instead it uses a simple row-based approach which
 * has been plenty good enough. It will only be inefficient if you have a lot of textures with
 * different heights.
 * 
 * You can use this to batch generated textures which you can only do (in a simple way) 
 * at runtime.
 * 
 * Usage:
 * 
 * ```typescript
 * // Inside a Phaser.Scene (usually preloader)
 * const dynamicTextureManager = new DynamicTextureManager(this);
 * this.dynamicTextureManager.createDynamicTexture('sprites', 2048, 2048, true);
 * // Start batch mode for efficient drawing (optional)
 * dynamicTextureManager.dynamicTexture.beginDraw();
 * // Add textures to the dynamic texture
 * dynamicTextureManager.addTextureToDynamicTexture('existingTextureWithoutFrames', 'newFrameName1');
 * dynamicTextureManager.addFrameToDynamicTexture('existingTextureWithFrames', 'existingFrameName', 'newFrameName2');
 * dynamicTextureManager.addTextureAtlasToDynamicTexture(this.textures.get('existingTextureAtlas'));
 * const texture = 
 * // End batch mode and commit all draws (optional, required if you used startDraw)
 * dynamicTextureManager.dynamicTexture.endDraw();
 * ```
 */
export class DynamicTextureManager {
    scene: Scene;
    dynamicTexture: Phaser.Textures.DynamicTexture;
    width: number;
    height: number;

    rows: Array<RowData> = [];

    constructor(scene: Scene) {
        this.scene = scene;
    }

    createDynamicTexture = (key: string, width: number, height: number, isSpriteTexture: boolean) => {
        const dynamicTexture = this.scene.textures.addDynamicTexture(key, width, height);
        if(!dynamicTexture) {
            console.error("Failed to create dynamic texture with key: " + key);
            return null;
        }

        dynamicTexture.setIsSpriteTexture(isSpriteTexture);

        this.dynamicTexture = dynamicTexture;
        this.width = width;
        this.height = height;
        return this.dynamicTexture;
    }

    getRow = (width: number, height: number) => {
        let row;
        // If a row of the correct height exists with enough space, use it
        for(let i = 0; i < this.rows.length; i++) {
            row = this.rows[i];
            if(row.height === height && row.currentXOffset + width <= this.width) {
                return row;
            }
        }

        const currentYPosition = row ? row.currentYPosition : 0;
        if(currentYPosition + height > this.height) {
            console.error("Dynamic texture is full, cannot add more textures.");
            console.trace();
            return null;
        }
        
        const newYPosition = currentYPosition + (row ? row.height : 0);
        this.rows.push(new RowData(height, newYPosition));

        return this.rows[this.rows.length - 1];
    }

    addTextureToDynamicTexture = (textureKey: string, newFrameName: string) => {
        // Get the underlying image to determine width/height
        const texture = this.scene.textures.get(textureKey);
        if(!texture) {
            console.error("Failed to get texture with key: " + textureKey);
            console.trace();
            return;
        }
        const image = texture.getSourceImage();

        // Find a row to place the texture in
        const row = this.getRow(image.width, image.height);

        if(!row) {
            console.error("Failed to get row for texture with key: " + textureKey);
            console.trace();
            return;
        }

        // Actually draw the texture onto the dynamic texture
        if(this.dynamicTexture.isDrawing) {
            this.dynamicTexture.batchDraw(textureKey, row.currentXOffset, row.currentYPosition);
        } else {
            this.dynamicTexture.draw(textureKey, row.currentXOffset, row.currentYPosition);
        }

        // Set up a frame so we can reference it easily
        this.dynamicTexture.add(newFrameName, 0, row.currentXOffset, row.currentYPosition, image.width, image.height);

        // Update the row offset for the next texture
        row.currentXOffset += image.width;
    }

    addFrameToDynamicTexture = (textureKey: string, frameName: string, newFrameName: string, alpha: number | undefined = undefined, tint: number | undefined = undefined) => {
        // Get the frame to determine width/height
        const texture = this.scene.textures.getFrame(textureKey, frameName);
        if(!texture) {
            console.error("Failed to get frame with key: " + textureKey + " and frame: " + frameName);
            console.trace();
            return;
        }

        // Find a row to place the texture in
        const row = this.getRow(texture.width, texture.height);

        if(!row) {
            console.error("Failed to get row for texture with key: " + textureKey);
            console.trace();
            return;
        }

        // Actually draw the texture onto the dynamic texture
        if(this.dynamicTexture.isDrawing) {
            this.dynamicTexture.batchDrawFrame(textureKey, frameName, row.currentXOffset, row.currentYPosition, alpha, tint);
        } else {
            this.dynamicTexture.drawFrame(textureKey, frameName, row.currentXOffset, row.currentYPosition, alpha, tint);
        }

        // Set up a frame so we can reference it easily
        this.dynamicTexture.add(newFrameName, 0, row.currentXOffset, row.currentYPosition, texture.width, texture.height);

        // Update the row offset for the next texture
        row.currentXOffset += texture.width;
    }

    addTextureAtlasToDynamicTexture = (textureAtlas: Phaser.Textures.Texture) => {
        // Iterate through each frame in the texture atlas
        textureAtlas.getFrameNames().forEach(frameName => {
            const frame = textureAtlas.get(frameName);
            if(frame) {
                // Add each frame to the dynamic texture
                this.addFrameToDynamicTexture(textureAtlas.key, frameName, frameName);
            }
        });
    }
}