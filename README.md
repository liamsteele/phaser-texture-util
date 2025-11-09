This repo contains a few texture helpers I've used to make Phaser development a bit nicer.

DynamicTextureManager allows you to create a DynamicTexture at runtime and add other textures to it dynamically. It handles filling the texture in a reasonably efficient way. You can add textures, texture frames, or whole atlases.

TextureColorExtractor allows you to find the unique colours in a texture. These could be used with TextureRecolorer to generate different sprites.

TextureRecolorer allows you to replace colours in a texture. This is useful because tinting is done at runtime and doesn't allow much control over the actual color. This allows you to create alternate versions of textures easily which are stored as actual textures so they're efficient.

I have no plans to maintain or extend this, and the interfaces are just what I wanted. Feel free to fork/copy/use the code however you like.
