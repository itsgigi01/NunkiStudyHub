import mongoose from "mongoose";
import { Comment } from "../models/Comment.js";
import { Task } from "../models/Task.js";
import { AppError } from "../utils/AppError.js";

const toId = (value) => {
  if (!mongoose.isValidObjectId(value)) throw new AppError("Invalid id", 400);
  return new mongoose.Types.ObjectId(String(value));
};

const accessibleTask = (req) =>
  Task.findOne({
    _id: req.params.id,
    $or: [{ owner: req.user._id }, { subject: { $in: req.subjectIds } }],
  }).select("_id").lean();

export const listComments = async (req, res, next) => {
  try {
    const taskId = toId(req.params.id);
    const [row] = await Task.aggregate([
      { $match: { _id: taskId, $or: [{ owner: req.user._id }, { subject: { $in: req.subjectIds } }] } },
      {
        $lookup: {
          from: "comments",
          localField: "_id",
          foreignField: "task",
          pipeline: [
            { $sort: { createdAt: 1 } },
            { $lookup: { from: "users", localField: "author", foreignField: "_id", as: "authorDoc" } },
            {
              $addFields: {
                author: {
                  $cond: [
                    { $gt: [{ $size: "$authorDoc" }, 0] },
                    {
                      _id: { $first: "$authorDoc._id" },
                      name: { $first: "$authorDoc.name" },
                      avatar: { $first: "$authorDoc.avatar" },
                    },
                    null,
                  ],
                },
              },
            },
            { $project: { authorDoc: 0 } },
          ],
          as: "comments",
        },
      },
      { $project: { _id: 0, comments: 1 } },
    ]);
    if (!row) throw new AppError("Tarea no encontrada", 404);
    res.json({ success: true, data: row.comments });
  } catch (err) { next(err); }
};

export const createComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (typeof text !== "string" || !text.trim()) throw new AppError("El comentario es obligatorio", 400);
    if (!(await accessibleTask(req))) throw new AppError("Tarea no encontrada", 404);
    const comment = await Comment.create({ task: req.params.id, author: req.user._id, text: text.trim() });
    res.status(201).json({ success: true, data: comment });
  } catch (err) { next(err); }
};

export const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id).lean();
    if (!comment) throw new AppError("Comentario no encontrado", 404);
    if (String(comment.author) !== String(req.user._id)) throw new AppError("No podés eliminar este comentario", 403);
    await Comment.deleteOne({ _id: comment._id });
    res.json({ success: true, data: { message: "Comentario eliminado" } });
  } catch (err) { next(err); }
};
