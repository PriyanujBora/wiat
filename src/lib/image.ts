import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImageManipulatorContext, ImageRef } from 'expo-image-manipulator';

/**
 * Longest edge sent for analysis. At JPEG 0.75 a 1024px plate photo is about 150–250 KB,
 * quick on mobile data and still sharp enough to tell roti from paratha.
 */
const ANALYSIS_EDGE = 1024;
const ANALYSIS_QUALITY = 0.75;
const THUMBNAIL_EDGE = 192;

export type PickedImage = { uri: string; base64: string; thumbnail: string };

/** Thrown when camera access is refused, so the UI can explain how to fix it. */
export class PermissionDeniedError extends Error {
  constructor(message = 'Camera access is off. Turn it on in Settings to take a photo.') {
    super(message);
    this.name = 'PermissionDeniedError';
  }
}

/** Resize only the long edge, and only when it is longer than `longEdge`. */
function downscale(source: ImageRef, longEdge: number): ImageManipulatorContext {
  const context = ImageManipulator.manipulate(source);
  if (Math.max(source.width, source.height) <= longEdge) return context;
  return source.height > source.width ? context.resize({ height: longEdge }) : context.resize({ width: longEdge });
}

async function prepare(uri: string): Promise<PickedImage> {
  const source = await ImageManipulator.manipulate(uri).renderAsync();

  const full = await (await downscale(source, ANALYSIS_EDGE).renderAsync()).saveAsync({
    base64: true,
    compress: ANALYSIS_QUALITY,
    format: SaveFormat.JPEG,
  });
  const thumb = await (await downscale(source, THUMBNAIL_EDGE).renderAsync()).saveAsync({
    base64: true,
    compress: 0.6,
    format: SaveFormat.JPEG,
  });

  if (!full.base64 || !thumb.base64) {
    throw new Error('The photo could not be prepared.');
  }
  return {
    uri: full.uri,
    base64: full.base64,
    thumbnail: `data:image/jpeg;base64,${thumb.base64}`,
  };
}

export async function captureFromCamera(): Promise<PickedImage | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new PermissionDeniedError();
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 1,
    allowsEditing: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? prepare(asset.uri) : null;
}

export async function pickFromLibrary(): Promise<PickedImage | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1,
    allowsEditing: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? prepare(asset.uri) : null;
}
