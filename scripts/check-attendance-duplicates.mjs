import { createRequire } from 'node:module'

const url = process.env.DATABASE_URL
if (!url) throw new Error('Set DATABASE_URL to the academy database to inspect.')

const resolve = createRequire(import.meta.url)
const fromAdapter = createRequire(resolve.resolve('@payloadcms/db-mongodb'))
const fromMongoose = createRequire(fromAdapter.resolve('mongoose'))
const { MongoClient } = fromMongoose('mongodb')
const connection = await MongoClient.connect(url)

try {
  const db = connection.db()
  const attendanceDuplicates = [
    {
      collection: 'attendance-sessions',
      match: { sessionDate: { $type: 'date' }, batch: { $exists: true } },
      key: { batch: '$batch', date: { $dateToString: { date: '$sessionDate', format: '%Y-%m-%d', timezone: 'Asia/Kolkata' } } },
    },
    {
      collection: 'attendance-records',
      match: { session: { $exists: true }, student: { $exists: true } },
      key: { session: '$session', student: '$student' },
    },
  ]
  for (const { collection, match, key } of attendanceDuplicates) {
    const duplicates = await db.collection(collection).aggregate([
      { $match: match },
      { $group: { _id: key, count: { $sum: 1 }, ids: { $push: '$_id' } } },
      { $match: { count: { $gt: 1 } } },
    ]).toArray()
    console.log(JSON.stringify({ collection, duplicateGroups: duplicates }, null, 2))
    if (duplicates.length) process.exitCode = 2
  }
} finally {
  await connection.close()
}
