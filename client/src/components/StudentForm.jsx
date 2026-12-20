import React, { useState } from "react";

const emptyStudent = {
  name: "",
  email: "",
  phoneNumber: "",
  course: "",
  age: "",
  gender: "",
  year: "",
};

function StudentForm({ initialStudent, isDisabled, isSubmitting, onCancel, onSubmit }) {
  const [student, setStudent] = useState(() =>
    initialStudent
      ? {
          name: initialStudent.name,
          email: initialStudent.email,
          phoneNumber: initialStudent.phoneNumber || "",
          course: initialStudent.course,
          age: initialStudent.age ?? "",
          gender: initialStudent.gender || "",
          year: initialStudent.year || "",
        }
      : emptyStudent,
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setStudent((currentStudent) => ({
      ...currentStudent,
      [name]: value,
    }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const wasSaved = await onSubmit({ ...student, age: Number(student.age) });
    if (wasSaved) {
      setStudent(emptyStudent);
    }
  }

  return (
    <form className="student-form" onSubmit={handleSubmit}>
      <div className="student-form-fields">
        <div className="student-form-field">
          <label htmlFor="name">Full name</label>
          <input
            id="name"
            name="name"
            type="text"
            value={student.name}
            onChange={handleChange}
            autoComplete="name"
            disabled={isSubmitting || isDisabled}
            required
          />
        </div>

        <div className="student-form-field">
          <label htmlFor="phoneNumber">Phone number</label>
          <input
            id="phoneNumber"
            name="phoneNumber"
            type="tel"
            value={student.phoneNumber}
            onChange={handleChange}
            autoComplete="tel"
            disabled={isSubmitting || isDisabled}
            required
          />
        </div>

        <div className="student-form-field">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            value={student.email}
            onChange={handleChange}
            autoComplete="email"
            disabled={isSubmitting || isDisabled}
            required
          />
        </div>

        <div className="student-form-field">
          <label htmlFor="course">Course</label>
          <input
            id="course"
            name="course"
            type="text"
            value={student.course}
            onChange={handleChange}
            disabled={isSubmitting || isDisabled}
            required
          />
        </div>

        <div className="student-form-field">
          <label htmlFor="age">Age</label>
          <input
            id="age"
            name="age"
            type="number"
            min="1"
            max="120"
            step="1"
            value={student.age}
            onChange={handleChange}
            inputMode="numeric"
            disabled={isSubmitting || isDisabled}
            required
          />
        </div>

        <div className="student-form-field">
          <label htmlFor="gender">Gender</label>
          <select
            id="gender"
            name="gender"
            value={student.gender}
            onChange={handleChange}
            disabled={isSubmitting || isDisabled}
            required
          >
            <option value="" disabled>Select gender</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Non-binary">Non-binary</option>
            <option value="Other">Other</option>
            <option value="Prefer not to say">Prefer not to say</option>
          </select>
        </div>

        <div className="student-form-field">
          <label htmlFor="year">Year of study</label>
          <select
            id="year"
            name="year"
            value={student.year}
            onChange={handleChange}
            disabled={isSubmitting || isDisabled}
            required
          >
            <option value="" disabled>Select year</option>
            <option value="1st year">1st year</option>
            <option value="2nd year">2nd year</option>
            <option value="3rd year">3rd year</option>
            <option value="4th year">4th year</option>
            <option value="5th year">5th year</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <button
        className={`student-form-action ${
          initialStudent ? "student-form-action--edit" : "student-form-action--add"
        }`}
        type="submit"
        disabled={isSubmitting || isDisabled}
      >
        {isSubmitting ? "Saving..." : initialStudent ? "Save changes" : "Add student"}
      </button>
      {initialStudent && (
        <button
          className="cancel-button"
          type="button"
          onClick={onCancel}
          disabled={isSubmitting || isDisabled}
        >
          Cancel edit
        </button>
      )}
    </form>
  );
}

export default StudentForm;
