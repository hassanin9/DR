import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGODB_URI;

async function dropTestDatabase() {
  if (!uri) {
    console.error('Error: MONGODB_URI is not set in environment.');
    process.exit(1);
  }

  console.log('Connecting to MongoDB Atlas...');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log('Connected successfully.');

  const adminDb = mongoose.connection.db.admin();
  const { databases } = await adminDb.listDatabases();
  console.log('Existing databases:', databases.map((d) => d.name));

  const testDbInfo = databases.find((d) => d.name === 'test');
  if (!testDbInfo) {
    console.log('Database "test" does not exist in cluster.');
  } else {
    console.log('Found database "test". Dropping it now...');
    const testDb = mongoose.connection.client.db('test');
    const result = await testDb.dropDatabase();
    console.log('Drop result:', result);
    console.log('Successfully dropped database "test"!');
  }

  const { databases: remainingDbs } = await adminDb.listDatabases();
  console.log('Current cluster databases:', remainingDbs.map((d) => d.name));

  await mongoose.disconnect();
  console.log('Disconnected cleanly.');
}

dropTestDatabase().catch((err) => {
  console.error('Error dropping database "test":', err.message);
  process.exit(1);
});

