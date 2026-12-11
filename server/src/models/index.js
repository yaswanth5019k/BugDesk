import { Schema } from 'mongoose';
import { issueSchema } from './Issue.js';

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  passwordHash: { type: String, required: true, select: false }
}, { timestamps: true });

const projectSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  issueCount: { type: Number, default: 0, min: 0 }
}, { timestamps: true });
projectSchema.index({ owner: 1, createdAt: -1 });

const counterSchema = new Schema({
  _id: String,
  value: { type: Number, default: 0 }
}, { versionKey: false });

export async function initializeModels(connection) {
  const models = {
    User: connection.model('User', userSchema),
    Project: connection.model('Project', projectSchema),
    Issue: connection.model('Issue', issueSchema),
    Counter: connection.model('Counter', counterSchema)
  };
  for (const model of Object.values(models)) {
    await model.createCollection();
    await model.createIndexes();
    const indexes = await model.listIndexes();
    console.log(model.modelName, 'indexes:', indexes.map(index => index.name).join(', '));
  }
  return models;
}
