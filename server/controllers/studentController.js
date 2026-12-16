const supabase = require("../config/supabase");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../middleware/asyncHandler");
const { toStudent } = require("../utils/recordMappers");

const studentFieldMap = {
  studentId: "student_id",
  fullName: "full_name",
  email: "email",
  phone: "phone",
  department: "department",
  semester: "semester",
  gender: "gender",
  dateOfBirth: "date_of_birth",
  address: "address",
  profilePhoto: "profile_photo",
};

const toStudentRow = (input) =>
  Object.entries(studentFieldMap).reduce((row, [field, column]) => {
    if (input[field] !== undefined) row[column] = input[field];
    return row;
  }, {});

// @desc    Create a new student
// @route   POST /api/students
// @access  Private
const createStudent = asyncHandler(async (req, res) => {
  const studentData = {
    ...toStudentRow(req.body),
    student_id: req.body.studentId.trim().toUpperCase(),
    full_name: req.body.fullName.trim(),
    email: req.body.email.trim().toLowerCase(),
    created_by: req.user._id,
  };

  const { data: row, error } = await supabase
    .from("students")
    .insert(studentData)
    .select("*")
    .single();

  if (error) throw error;

  res.status(201).json({
    success: true,
    message: "Student added successfully",
    student: toStudent(row),
  });
});

// @desc    Get all students (supports search, filter, pagination)
// @route   GET /api/students
// @access  Private
const getStudents = asyncHandler(async (req, res) => {
  const {
    search,
    department,
    page = 1,
    limit = 10,
    sort = "-createdAt",
  } = req.query;

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.max(parseInt(limit, 10) || 10, 1);
  const skip = (pageNum - 1) * limitNum;
  const sortFields = {
    studentId: "student_id",
    fullName: "full_name",
    email: "email",
    department: "department",
    semester: "semester",
    createdAt: "created_at",
    updatedAt: "updated_at",
  };
  const sortValue = typeof sort === "string" ? sort : "-createdAt";
  const descending = sortValue.startsWith("-");
  const requestedSortField = descending ? sortValue.slice(1) : sortValue;
  const sortField = sortFields[requestedSortField] || "created_at";

  let query = supabase
    .from("students")
    .select("*", { count: "exact" })
    .order(sortField, { ascending: !descending })
    .range(skip, skip + limitNum - 1);

  if (typeof department === "string" && department) {
    query = query.eq("department", department);
  }

  if (typeof search === "string" && search.trim()) {
    const escapedSearch = search.trim().replace(/([,().\\%_*])/g, "\\$1");
    const pattern = `%${escapedSearch}%`;
    query = query.or(
      [
        `full_name.ilike.${pattern}`,
        `student_id.ilike.${pattern}`,
        `email.ilike.${pattern}`,
        `department.ilike.${pattern}`,
      ].join(",")
    );
  }

  const { data: rows, count, error } = await query;
  if (error) throw error;
  const students = rows.map(toStudent);
  const total = count || 0;

  res.status(200).json({
    success: true,
    count: students.length,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    students,
  });
});

// @desc    Get a single student by ID
// @route   GET /api/students/:id
// @access  Private
const getStudentById = asyncHandler(async (req, res) => {
  const { data: row, error } = await supabase
    .from("students")
    .select("*")
    .eq("id", req.params.id)
    .maybeSingle();

  if (error) throw error;
  if (!row) {
    throw new ApiError(404, "Student not found");
  }

  res.status(200).json({ success: true, student: toStudent(row) });
});

// @desc    Update a student
// @route   PUT /api/students/:id
// @access  Private
const updateStudent = asyncHandler(async (req, res) => {
  const updates = toStudentRow(req.body);
  if (req.body.studentId !== undefined) {
    updates.student_id = req.body.studentId.trim().toUpperCase();
  }
  if (req.body.fullName !== undefined) {
    updates.full_name = req.body.fullName.trim();
  }
  if (req.body.email !== undefined) {
    updates.email = req.body.email.trim().toLowerCase();
  }
  updates.updated_at = new Date().toISOString();

  const { data: row, error } = await supabase
    .from("students")
    .update(updates)
    .eq("id", req.params.id)
    .select("*")
    .maybeSingle();

  if (error) throw error;
  if (!row) throw new ApiError(404, "Student not found");

  res.status(200).json({
    success: true,
    message: "Student updated successfully",
    student: toStudent(row),
  });
});

// @desc    Delete a student
// @route   DELETE /api/students/:id
// @access  Private
const deleteStudent = asyncHandler(async (req, res) => {
  const { data: row, error } = await supabase
    .from("students")
    .delete()
    .eq("id", req.params.id)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!row) throw new ApiError(404, "Student not found");

  res.status(200).json({
    success: true,
    message: "Student deleted successfully",
  });
});

module.exports = {
  createStudent,
  getStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
};
