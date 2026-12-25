// Variables de entorno (.env en local, App Service en Azure)
import dotenv from 'dotenv';

dotenv.config();

export const port = process.env.PORT || 4000;
export const FORM_PASSWORD = process.env.FORM_PASSWORD;

export const mongo = {
  uri: process.env.MONGODB_URI,
  dbName: process.env.MONGODB_DB || process.env.MONGO_DB,
};

export const azure = {
  account: process.env.AZURE_STORAGE_ACCOUNT,
  container: process.env.AZURE_BLOB_CONTAINER,
  sasToken: (process.env.AZURE_SAS_TOKEN || '').replace(/^\?/, ''),
};

export function avisarConfiguracionIncompleta() {
  const faltan = ['MONGODB_URI', 'AZURE_STORAGE_ACCOUNT', 'AZURE_SAS_TOKEN', 'AZURE_BLOB_CONTAINER']
    .filter((k) => !process.env[k]);
  if (!mongo.dbName) faltan.push('MONGODB_DB');
  if (faltan.length) console.warn('⚠️ Faltan variables de entorno:', faltan.join(', '));
  if (!FORM_PASSWORD) console.warn('⚠️ Falta FORM_PASSWORD: nadie podrá ver las inscripciones');
}
