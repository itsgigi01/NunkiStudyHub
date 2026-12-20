import mongoose from "mongoose";
import bcrypt from "bcrypt";

const pomodoroSchema = new mongoose.Schema({
  focusMin: { type: Number, default: 25, min: 1 },
  shortBreakMin: { type: Number, default: 5, min: 1 },
  longBreakMin: { type: Number, default: 15, min: 1 },
  longBreakEvery: { type: Number, default: 4, min: 1 },
}, { _id: false });

const playlistSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  spotifyUrl: { type: String, required: true, trim: true },
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  avatar: { type: String, default: "" },
  settings: {
    pomodoro: { type: pomodoroSchema, default: () => ({}) },
    theme: { type: String, enum: ["light", "dark"], default: "light" },
  },
  playlists: { type: [playlistSchema], default: [] },
}, { timestamps: true });

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export const User = mongoose.model("User", userSchema);
