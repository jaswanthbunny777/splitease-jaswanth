import mongoose from 'mongoose';

export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri || !mongoUri.trim()) {
    throw new Error('MONGO_URI is missing in environment variables (.env).');
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected successfully: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}
