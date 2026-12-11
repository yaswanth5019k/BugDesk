import mongoose from 'mongoose';

const { Schema } = mongoose;
export const statuses = ['Open', 'In Progress', 'Testing', 'Resolved'];
export const priorities = ['Low', 'Medium', 'High', 'Critical'];

const activitySchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  event: { type: String, required: true },
  field: String,
  previous: String,
  current: String,
  at: { type: Date, default: Date.now }
}, { _id: false });

export const issueSchema = new Schema({
  issueId: { type: String, required: true, unique: true, immutable: true },
  project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  title: { type: String, trim: true, maxlength: 200, required: true },
  description: { type: String, trim: true, required: true },
  category: { type: String, required: true },
  priority: { type: String, enum: priorities, default: 'Medium' },
  status: { type: String, enum: statuses, default: 'Open' },
  stepsToReproduce: String,
  expectedBehavior: String,
  actualBehavior: String,
  resolvedAt: Date,
  activity: [activitySchema]
}, { timestamps: true });

issueSchema.index({ reporter: 1, createdAt: -1 });
issueSchema.index({ project: 1, status: 1 });
