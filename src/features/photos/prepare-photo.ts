import { ImageManipulator, SaveFormat, type ImageRef } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { stripJpegMetadata } from "./jpeg-metadata";
import { base64ToBytes, centeredSquare, JPEG_QUALITIES, MAX_PHOTO_BYTES, savedSide } from "./photo-processing";

// Adding a profile photo (#321): pick or take a picture, then turn it into the small, clean file
// that goes to the server. Everything here runs on the phone; the original picture (with its
// location and camera details) never leaves it.

export type PhotoSource = "library" | "camera";

// Camera access was refused (now or earlier), so the phone's settings are the only way back.
export class CameraPermissionError extends Error {
  constructor() {
    super("Camera access is off.");
    this.name = "CameraPermissionError";
  }
}

// Even the lowest quality step was over the server's limit (practically never happens).
export class PhotoTooBigError extends Error {
  constructor() {
    super("The photo is too big.");
    this.name = "PhotoTooBigError";
  }
}

// Decoding a 48-megapixel camera photo at full size can run a phone out of memory; 2048 px is
// still four times what we keep.
const LOAD_LIMIT = { maxWidth: 2048, maxHeight: 2048 };

// Opens the phone's photo picker or camera with its square cropper, so people choose what's in
// the circle themselves. null: they cancelled. The library needs no permission (the system
// picker only hands over the one picture chosen); the camera does.
export async function pickPhoto(source: PhotoSource): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    allowsEditing: true,
    // Android's cropper uses this; the iPhone's is always square.
    aspect: [1, 1],
    quality: 1,
    // We don't want the location or camera details, not even on the phone.
    exif: false,
  };
  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new CameraPermissionError();
    }
  }
  const result =
    source === "camera"
      ? await ImagePicker.launchCameraAsync({ ...options, cameraType: ImagePicker.CameraType.front })
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || result.assets.length === 0) {
    return null;
  }
  return result.assets[0].uri;
}

// The picked picture as the bytes we upload: a centred square, at most 512 × 512 px, JPEG,
// under the server's size limit, with every metadata block (EXIF, GPS, XMP, comments) removed.
// Re-saving through the image library usually drops them already; stripJpegMetadata makes sure,
// whatever the phone does.
export async function preparePhoto(uri: string): Promise<Uint8Array> {
  const refs: ImageRef[] = [];
  try {
    // First load it once to learn its real size (the picker's numbers can ignore rotation).
    const original = await ImageManipulator.manipulate(uri, LOAD_LIMIT).renderAsync();
    refs.push(original);
    const square = centeredSquare(original.width, original.height);
    const side = savedSide(square.width);
    const resized = await ImageManipulator.manipulate(original).crop(square).resize({ width: side, height: side }).renderAsync();
    refs.push(resized);

    for (const quality of JPEG_QUALITIES) {
      const saved = await resized.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64: true });
      if (saved.base64 === undefined) {
        throw new Error("The photo couldn't be read.");
      }
      const bytes = stripJpegMetadata(base64ToBytes(saved.base64));
      if (bytes.length <= MAX_PHOTO_BYTES) {
        return bytes;
      }
    }
    throw new PhotoTooBigError();
  } finally {
    // The decoded pictures live in native memory until released.
    for (const ref of refs) {
      ref.release();
    }
  }
}
