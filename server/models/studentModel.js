import mongoose from "mongoose";

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    trim: true,
  },
  phoneNumber: {
    type: String,
    required: true,
    trim: true,
  },
  course: {
    type: String,
    required: true,
    trim: true,
  },
  age: {
    type: Number,
    required: true,
    min: 1,
    max: 120,
    validate: {
      validator: Number.isInteger,
      message: "Age must be a whole number.",
    },
  },
  gender: {
    type: String,
    required: true,
    enum: ["Female", "Male", "Non-binary", "Other", "Prefer not to say"],
  },
  year: {
    type: String,
    required: true,
    enum: ["1st year", "2nd year", "3rd year", "4th year", "5th year", "Other"],
  },
});

const Student = mongoose.model("Student", studentSchema);

export default Student;

