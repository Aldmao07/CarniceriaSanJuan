require('dotenv').config();
const { MongoClient } = require('mongodb');
if (!process.env.MONGODB_URI) throw new Error('Falta MONGODB_URI en servidor/.env');
const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 12000 });
let database;
async function conectar() {
  await client.connect();
  database = client.db(process.env.MONGODB_DB || 'carniceria_san_juan');
  await database.command({ ping: 1 });
  await database.collection('usuarios').createIndex({ correo: 1 }, { unique: true });
  await database.collection('usuarios').createIndex({ nombreClave: 1 }, { unique: true });
  await database.collection('productos').createIndex({ nombreClave: 1 }, { unique: true });
  return database;
}
function db() { if (!database) throw new Error('MongoDB no ha conectado'); return database; }
module.exports = { conectar, db, client };
