const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, maxlength: 4000 },
  readAt: { type: Date, default: null },
}, { timestamps: true });

MessageSchema.index({ sender: 1, recipient: 1, createdAt: -1 });
module.exports = mongoose.model('Message', MessageSchema);
