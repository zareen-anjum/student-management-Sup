const toUser = (row) => {
  if (!row) return null;

  return {
    _id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    avatar: row.avatar,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const toStudent = (row) => {
  if (!row) return null;

  return {
    _id: row.id,
    studentId: row.student_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    department: row.department,
    semester: row.semester,
    gender: row.gender,
    dateOfBirth: row.date_of_birth,
    address: row.address,
    profilePhoto: row.profile_photo,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

module.exports = { toUser, toStudent };
