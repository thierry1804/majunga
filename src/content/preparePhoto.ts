import { fitWithin } from './content'

/**
 * Allège une photo de téléphone avant l'envoi : le serveur peut refuser les gros fichiers,
 * et les visiteurs la téléchargent. En cas d'échec, on envoie l'original.
 */
export async function preparePhoto(file: File): Promise<File> {
  try {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const [width, height] = fitWithin(image.width, image.height, 2400)
    if (width === image.width && file.size <= 1.5 * 1024 * 1024) return file
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.86))
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}
