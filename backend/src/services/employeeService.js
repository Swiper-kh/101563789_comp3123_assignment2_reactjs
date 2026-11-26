const path = require('path');
const Employee = require('../models/Employee');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { UPLOAD_DIR } = require('../config/env');
const { removeFile } = require('../middleware/upload');

// Every query below is scoped by { user: ownerId }, where ownerId comes from the
// verified JWT. A user cannot reach another user's data by changing eid.

// Deletes a stored picture. path.basename() keeps the delete inside UPLOAD_DIR
// even if a stored value were ever tampered with.
const deletePicture = (publicPath) => {
  if (publicPath) removeFile(path.join(UPLOAD_DIR, path.basename(publicPath)));
};

// Escapes regex special characters so user text is matched literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const listForOwner = (ownerId) =>
  Employee.find({ user: ownerId }).sort({ created_at: -1 }).lean();

function searchForOwner(ownerId, { department, position }) {
  const filter = { user: ownerId };
  if (department) filter.department = { $regex: escapeRegex(department), $options: 'i' };
  if (position) filter.position = { $regex: escapeRegex(position), $options: 'i' };
  return Employee.find(filter).sort({ created_at: -1 }).limit(200).lean();
}

async function createForOwner(ownerId, data, picture) {
  try {
    const employee = await Employee.create({ ...data, profile_picture: picture || null, user: ownerId });
    logger.info('Employee created', { user_id: ownerId, employee_id: employee._id.toString(), picture: Boolean(picture) });
    return employee.toObject();
  } catch (err) {
    deletePicture(picture);
    throw err;
  }
}

// Explains WHY an owner-scoped lookup found nothing: 403 if the employee
// exists under a different owner, 404 if it does not exist at all.
async function rejectMissing(ownerId, eid, action) {
  const exists = await Employee.exists({ _id: eid });
  if (exists) {
    logger.warn('Authorization failed: employee belongs to another user', { user_id: ownerId, employee_id: eid, action });
    throw ApiError.forbidden('You are not allowed to access this employee');
  }
  throw ApiError.notFound('Employee not found');
}

async function getForOwner(ownerId, eid) {
  const employee = await Employee.findOne({ _id: eid, user: ownerId }).lean();
  if (!employee) await rejectMissing(ownerId, eid, 'read');
  return employee;
}

async function updateForOwner(ownerId, eid, changes, { newPicture, removePicture } = {}) {
  const existing = await Employee.findOne({ _id: eid, user: ownerId }).select('profile_picture').lean();
  if (!existing) {
    deletePicture(newPicture); // uploaded file is discarded when the request is not allowed
    await rejectMissing(ownerId, eid, 'update');
  }

  const set = { ...changes };
  if (newPicture) set.profile_picture = newPicture;
  else if (removePicture) set.profile_picture = null;

  if (Object.keys(set).length === 0) {
    throw ApiError.badRequest('Provide at least one field to update');
  }

  let employee;
  try {
    employee = await Employee.findOneAndUpdate(
      { _id: eid, user: ownerId },
      { $set: set },
      { returnDocument: 'after', runValidators: true, lean: true }
    );
  } catch (err) {
    deletePicture(newPicture);
    throw err;
  }

  // Old file is removed only after the new value is saved
  if ((newPicture || removePicture) && existing.profile_picture) deletePicture(existing.profile_picture);

  logger.info('Employee updated', { user_id: ownerId, employee_id: eid, fields: Object.keys(set).join(',') });
  return employee;
}

async function deleteForOwner(ownerId, eid) {
  const employee = await Employee.findOneAndDelete({ _id: eid, user: ownerId }).select('profile_picture').lean();
  if (!employee) await rejectMissing(ownerId, eid, 'delete');
  deletePicture(employee.profile_picture);
  logger.info('Employee deleted', { user_id: ownerId, employee_id: eid });
}

module.exports = { listForOwner, searchForOwner, createForOwner, getForOwner, updateForOwner, deleteForOwner, escapeRegex };
