// Azure Blob Storage (opcional: null si no está configurado)
import { BlobServiceClient } from '@azure/storage-blob';
import { azure } from './config.js';

const { account, container, sasToken } = azure;

export const blobContainer = (account && sasToken && container)
  ? new BlobServiceClient(`https://${account}.blob.core.windows.net?${sasToken}`).getContainerClient(container)
  : null;

// Middleware: corta la petición si no hay almacenamiento de fotos
export function requireBlob(req, res, next) {
  if (!blobContainer) return res.status(503).json({ error: 'Almacenamiento de fotos no configurado' });
  return next();
}
