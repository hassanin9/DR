import 'dotenv/config';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';

const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;

export async function migrateVisitFinancialFields() {
  if (!mongoUri) {
    throw new Error('Set MONGO_URI or MONGODB_URI before running this migration.');
  }

  try {
    await mongoose.connect(mongoUri);
    const visits = mongoose.connection.collection('visits');
    const result = await visits.updateMany({}, [
      {
        $set: {
          price: { $ifNull: ['$price', { $ifNull: ['$cost', 0] }] },
        },
      },
      { $unset: ['financialNotes', 'cost', 'amount'] },
    ]);

    console.log(`Updated ${result.modifiedCount} visit document(s).`);

    const collections = await mongoose.connection.db.listCollections(
      { name: 'patienthistories' },
      { nameOnly: true },
    ).toArray();
    if (collections.length > 0 && process.argv.includes('--drop-patienthistories')) {
      await mongoose.connection.db.dropCollection('patienthistories');
      console.log('Dropped patienthistories collection.');
    } else if (collections.length > 0) {
      console.log('Skipped dropping patienthistories; pass --drop-patienthistories to confirm.');
    } else {
      console.log('patienthistories collection does not exist; nothing to drop.');
    }
  } finally {
    await mongoose.disconnect();
  }
}

const isMain = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  migrateVisitFinancialFields().catch((error) => {
    console.error('Visit financial fields migration failed:', error);
    process.exitCode = 1;
  });
}
