import { fitWithin, mustRedraw, shortName } from './content'

/** Du plus fidèle au plus léger : on s'arrête dès que le fichier passe sous la limite du serveur. */
const STEPS = [[2400, 0.86], [2400, 0.72], [1920, 0.74], [1600, 0.68], [1280, 0.65]]
const TARGET = 1.5 * 1024 * 1024

/**
 * Redresse et allège une photo avant l'envoi : le serveur peut refuser les gros fichiers,
 * et les visiteurs la téléchargent. En cas d'échec, on envoie l'original.
 */
export async function preparePhoto(file: File): Promise<File> {
  try {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
    if (!mustRedraw(file, image.width, image.height)) return file

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')!
    let blob: Blob | null = null
    for (const [max, quality] of STEPS) {
      const [width, height] = fitWithin(image.width, image.height, max)
      canvas.width = width
      canvas.height = height
      context.fillStyle = '#fff' // une transparence deviendrait noire en JPEG
      context.fillRect(0, 0, width, height)
      context.drawImage(image, 0, 0, width, height)
      blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality))
      if (!blob || blob.size <= TARGET) break
    }
    return blob ? new File([blob], shortName(file.name, 'jpg'), { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}
