import { Subject } from "../models/Subject.js";

export const mySubjectIds = async (userId) =>
  (await Subject.find({ $or: [{ owner: userId }, { members: userId }] }).select("_id")).map((s) => s._id);
