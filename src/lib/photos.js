// Browser-side photo helpers bound to the build-time manifest.
import manifest from 'virtual:photos';
import { photoUrl as photoUrlFrom, resolvePhoto as resolvePhotoFrom } from './photo-source.js';

export { manifest as photoManifest };
export const resolvePhoto = (photo) => resolvePhotoFrom(photo, manifest);
export const photoUrl = (photo, width) => photoUrlFrom(photo, width, manifest);
