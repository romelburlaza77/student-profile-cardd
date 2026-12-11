

import { useEffect, useState } from "react";
import {
  createStudent,
  deleteStudent as deleteStudentRecord,
  getStudents,
  updateStudent as updateStudentRecord,
  type Student,
} from "./api";
import "./App.css";

type StudentSection = Pick<Student, "course" | "yearLevel" | "section">;
type StudentSectionGroup = StudentSection & { studentCount: number };

const normalizeSection = (section: string) =>
  section
    .trim()
    .toUpperCase()
    .replace(/^(BLOCK|SECTION)\s*/, "")
    .replace(/[^A-Z0-9]/g, "");

const getSectionKey = ({ course, yearLevel, section }: StudentSection) =>
  JSON.stringify([
    course.trim().toLowerCase(),
    yearLevel.trim().toLowerCase(),
    normalizeSection(section),
  ]);

const getSectionLabel = ({ section }: StudentSection) =>
  section.trim() || "Unassigned";

function App() {
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [activePage, setActivePage] = useState("All Students");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedSection, setSelectedSection] =
    useState<StudentSection | null>(null);
  const [selectedSectionCourse, setSelectedSectionCourse] = useState<
    string | null
  >(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(
    () => localStorage.getItem("student-portal-theme") === "dark"
  );

  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("All Courses");
  const [yearFilter, setYearFilter] = useState("All Years");

  const [newStudent, setNewStudent] = useState({
    name: "",
    studentId: "",
    course: "",
    yearLevel: "",
    section: "",
    email: "",
  });

  const [message, setMessage] = useState("");

  useEffect(() => {
    const theme = isDarkMode ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("student-portal-theme", theme);
  }, [isDarkMode]);

  useEffect(() => {
    let isCurrent = true;

    getStudents()
      .then((loadedStudents) => {
        if (isCurrent) setStudents(loadedStudents);
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setPageError(
            error instanceof Error ? error.message : "Could not load students."
          );
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const initials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      student.studentId.toLowerCase().includes(search.toLowerCase());

    const matchesCourse =
      courseFilter === "All Courses" ||
      student.course === courseFilter;

    const matchesYear =
      yearFilter === "All Years" ||
      student.yearLevel === yearFilter;

    const matchesSection =
      !selectedSection ||
      getSectionKey(student) === getSectionKey(selectedSection);

    return matchesSearch && matchesCourse && matchesYear && matchesSection;
  });
  const courseCount = new Set(students.map((student) => student.course)).size;
  const courses = Array.from(new Set(students.map((student) => student.course)))
    .filter(Boolean)
    .sort((first, second) => first.localeCompare(second));
  const studentSections = Array.from(
    students.reduce((groups, student) => {
      const section = {
        course: student.course,
        yearLevel: student.yearLevel,
        section: student.section,
      };
      const key = getSectionKey(section);
      const group = groups.get(key);

      if (group) {
        group.studentCount += 1;
      } else {
        groups.set(key, { ...section, studentCount: 1 });
      }

      return groups;
    }, new Map<string, StudentSectionGroup>()).values()
  ).sort((first, second) =>
    getSectionLabel(first).localeCompare(getSectionLabel(second))
  );
  const sectionStudents = selectedSection
    ? students.filter(
        (student) =>
          getSectionKey(student) === getSectionKey(selectedSection)
      )
    : [];

  const updateStudent = (field: keyof Student, value: string) => {
    if (!selectedStudent) return;

    setSelectedStudent({
      ...selectedStudent,
      [field]: value,
    });
  };

  const saveStudentChanges = async () => {
    if (!selectedStudent) return;

    try {
      const savedStudent = await updateStudentRecord(
        selectedStudent.id,
        selectedStudent
      );
      setStudents((previous) =>
        previous.map((student) =>
          student.id === savedStudent.id ? savedStudent : student
        )
      );
      setSelectedStudent(savedStudent);
      setPageError("");
      setIsEditing(false);
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Could not save student."
      );
    }

  };

  const addStudent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const duplicateId = students.some(
      (student) =>
        student.studentId.toLowerCase() ===
        newStudent.studentId.trim().toLowerCase()
    );

    if (duplicateId) {
      setMessage("This Student ID already exists.");
      return;
    }

    const studentToAdd = {
      ...newStudent,
      name: newStudent.name.trim(),
      studentId: newStudent.studentId.trim(),
      section: newStudent.section.trim(),
      email: newStudent.email.trim(),
    };

    try {
      const savedStudent = await createStudent(studentToAdd);
      setStudents((previous) => [...previous, savedStudent]);
      setNewStudent({
        name: "",
        studentId: "",
        course: "",
        yearLevel: "",
        section: "",
        email: "",
      });
      setMessage("");
      setPageError("");
      setShowAddForm(false);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not add student."
      );
    }
  };

  const deleteStudent = async (student: Student) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name}?`
    );

    if (!confirmed) return;

    try {
      await deleteStudentRecord(student.id);
      setStudents((previous) =>
        previous.filter((item) => item.id !== student.id)
      );
      setPageError("");

      if (selectedStudent?.id === student.id) {
        setSelectedStudent(null);
        setActivePage("All Students");
      }
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Could not delete student."
      );
    }
  };

  const openProfile = (student: Student) => {
    setSelectedStudent({ ...student });
    setIsEditing(false);
    setActivePage("Profile");
  };

  const goToAllStudents = () => {
    setSelectedStudent(null);
    setSelectedSection(null);
    setSelectedSectionCourse(null);
    setIsEditing(false);
    setShowAddForm(false);
    setActivePage("All Students");
  };

  const returnToStudentList = () => {
    setSelectedStudent(null);
    setIsEditing(false);
    setActivePage(selectedSection ? "Sections" : "All Students");
  };

  const openSection = (section: StudentSection) => {
    setSelectedSection(section);
    setSelectedStudent(null);
    setIsEditing(false);
    setShowAddForm(false);
    setActivePage("Sections");
  };

  const openSections = () => {
    setSelectedStudent(null);
    setSelectedSection(null);
    setSelectedSectionCourse(null);
    setIsEditing(false);
    setShowAddForm(false);
    setSearch("");
    setCourseFilter("All Courses");
    setYearFilter("All Years");
    setActivePage("Sections");
  };

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-logo">
          <div className="logo-icon">SP</div>
          <div>
            <h2>Student Profile Card</h2>
            <p>Student Information System</p>
          </div>
        </div>

        <div className="header-actions">
          <span className="header-label">STUDENT PROFILE CARD</span>
          <button
            className={`theme-toggle ${isDarkMode ? "is-dark" : ""}`}
            type="button"
            aria-label={`Switch to ${isDarkMode ? "light" : "dark"} mode`}
            aria-pressed={isDarkMode}
            onClick={() => setIsDarkMode((current) => !current)}
          >
            <span className="theme-toggle-indicator" aria-hidden="true" />
            {isDarkMode ? "Dark mode" : "Light mode"}
          </button>
        </div>
      </header>

      <div className="dashboard-layout">
        <aside className="sidebar">
          <p className="sidebar-label">MAIN MENU</p>

          <button
            className={`sidebar-link ${
              activePage === "All Students" && !selectedSection ? "active" : ""
            }`}
            onClick={goToAllStudents}
            type="button"
          >
            <span>All Students</span>
          </button>

          <button
            className={`sidebar-link ${
              activePage === "Sections" ? "active" : ""
            }`}
            onClick={openSections}
            type="button"
          >
            <span>Departments</span>
          </button>

          <button
            className={`sidebar-link sidebar-settings-link ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => {
              setActivePage("Settings");
              setSelectedStudent(null);
              setSelectedSection(null);
              setSelectedSectionCourse(null);
              setIsEditing(false);
            }}
            type="button"
          >
            <span>Settings</span>
          </button>

          <div className="sidebar-bottom">
            <div className="sidebar-avatar">SP</div>
            <div className="sidebar-student">
              <strong>Student Portal</strong>
              <span>Administrator</span>
            </div>
          </div>
        </aside>

        <main className="main-content">
          {pageError && (
            <p className="form-message" role="alert">
              {pageError}
            </p>
          )}

          {activePage === "Sections" && (
            <>
              <div className="page-heading">
                <p className="breadcrumb">
                  Dashboard / Sections
                  {selectedSectionCourse && ` / ${selectedSectionCourse}`}
                  {selectedSection && ` / ${getSectionLabel(selectedSection)}`}
                </p>
                <h1>
                  {selectedSection
                    ? getSectionLabel(selectedSection)
                    : selectedSectionCourse || "Sections"}
                </h1>
                <p className="page-description">
                  {selectedSection
                    ? `${selectedSection.yearLevel} · ${selectedSection.course}`
                    : selectedSectionCourse
                      ? "Choose a section to view its students."
                      : "Choose a course to browse its student sections."}
                </p>
              </div>

              {isLoading ? (
                <section className="directory-card section-browser-empty">
                  <p>Loading courses and sections...</p>
                </section>
              ) : students.length === 0 ? (
                <section className="directory-card section-browser-empty">
                  <h2>No students yet</h2>
                  <p>Add students to see their courses and sections here.</p>
                  <button
                    className="settings-back-button"
                    onClick={goToAllStudents}
                    type="button"
                  >
                    Go to All Students
                  </button>
                </section>
              ) : selectedSection ? (
                <section className="directory-card section-browser-card">
                  <div className="directory-header">
                    <div>
                      <h2>Students in {getSectionLabel(selectedSection)}</h2>
                      <p>
                        {sectionStudents.length} student
                        {sectionStudents.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <button
                      className="cancel-button"
                      onClick={() => setSelectedSection(null)}
                      type="button"
                    >
                      Back to sections
                    </button>
                  </div>

                  <div className="student-list">
                    {sectionStudents.length > 0 ? (
                      sectionStudents.map((student) => (
                        <div className="student-row" key={student.id}>
                          <div className="student-list-avatar">
                            {initials(student.name)}
                          </div>
                          <div className="student-list-info">
                            <h3>{student.name}</h3>
                            <p>
                              {student.studentId} · {student.course}
                            </p>
                            <span>
                              {student.yearLevel} · {student.section}
                            </span>
                          </div>
                          <div className="student-row-actions">
                            <button
                              className="view-button"
                              onClick={() => openProfile(student)}
                              type="button"
                            >
                              View Profile
                            </button>
                            <button
                              className="delete-button"
                              onClick={() => deleteStudent(student)}
                              type="button"
                              aria-label={`Delete ${student.name}`}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="empty-state">
                        <h3>No students found</h3>
                        <p>This section currently has no students.</p>
                      </div>
                    )}
                  </div>
                </section>
              ) : selectedSectionCourse ? (
                <section className="directory-card section-browser-card">
                  <div className="directory-header">
                    <div>
                      <h2>Student sections</h2>
                      <p>{selectedSectionCourse}</p>
                    </div>
                    <button
                      className="cancel-button"
                      onClick={() => setSelectedSectionCourse(null)}
                      type="button"
                    >
                      Back to courses
                    </button>
                  </div>
                  <div className="section-browser-grid">
                    {studentSections
                      .filter(
                        (section) => section.course === selectedSectionCourse
                      )
                      .map((section) => (
                        <button
                          className="section-browser-tile"
                          key={getSectionKey(section)}
                          onClick={() => openSection(section)}
                          type="button"
                        >
                          <span className="section-browser-tile-label">
                            SECTION
                          </span>
                          <strong>{getSectionLabel(section)}</strong>
                          <span>
                            {section.yearLevel} · {section.studentCount} student
                            {section.studentCount !== 1 ? "s" : ""}
                          </span>
                        </button>
                      ))}
                  </div>
                </section>
              ) : (
                <section className="directory-card section-browser-card">
                  <div className="directory-header">
                    <div>
                      <h2>Courses</h2>
                      <p>{courses.length} course{courses.length !== 1 ? "s" : ""}</p>
                    </div>
                  </div>
                  <div className="section-browser-grid">
                    {courses.map((course) => {
                      const courseSections = studentSections.filter(
                        (section) => section.course === course
                      );
                      const studentCount = students.filter(
                        (student) => student.course === course
                      ).length;

                      return (
                        <button
                          className="section-browser-tile"
                          key={course}
                          onClick={() => setSelectedSectionCourse(course)}
                          type="button"
                        >
                          <span className="section-browser-tile-label">
                            COURSE
                          </span>
                          <strong>{course}</strong>
                          <span>
                            {courseSections.length} section
                            {courseSections.length !== 1 ? "s" : ""} ·{" "}
                            {studentCount} student
                            {studentCount !== 1 ? "s" : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}

          {activePage === "All Students" && (
            <>
              <div className="page-heading">
                <p className="breadcrumb">
                  Dashboard /{" "}
                  {showAddForm
                    ? "Add Student"
                    : selectedSection
                      ? `Sections / ${getSectionLabel(selectedSection)}`
                      : "All Students"}
                </p>
                <h1>
                  {showAddForm
                    ? "Add Student"
                    : selectedSection
                      ? `Section ${getSectionLabel(selectedSection)}`
                      : "All Students"}
                </h1>
                <p className="page-description">
                  {showAddForm
                    ? "Enter the student's information below."
                    : selectedSection
                    ? `${selectedSection.yearLevel} · ${selectedSection.course}`
                    : "Search, manage, and view student information."}
                </p>
              </div>

              {!showAddForm && (
                <div className="summary-grid">
                  <article className="summary-card">
                    <span className="summary-indicator summary-indicator-purple" />
                    <div>
                      <p>Total students</p>
                      <strong>{students.length}</strong>
                    </div>
                    <span className="summary-note">In your directory</span>
                  </article>
                  <article className="summary-card">
                    <span className="summary-indicator summary-indicator-blue" />
                    <div>
                      <p>Showing now</p>
                      <strong>{filteredStudents.length}</strong>
                    </div>
                    <span className="summary-note">Matching your filters</span>
                  </article>
                  <article className="summary-card">
                    <span className="summary-indicator summary-indicator-green" />
                    <div>
                      <p>Programs</p>
                      <strong>{courseCount}</strong>
                    </div>
                    <span className="summary-note">Courses represented</span>
                  </article>
                </div>
              )}

              <section
                className={
                  showAddForm ? "add-student-page-card" : "directory-card"
                }
              >
                {!showAddForm && (
                  <div className="directory-header">
                    <div>
                      <h2>Student Directory</h2>
                      <p>
                        {selectedSection
                          ? `${filteredStudents.length} student${filteredStudents.length !== 1 ? "s" : ""} in this section`
                          : `${students.length} registered student${students.length !== 1 ? "s" : ""}`}
                      </p>
                    </div>

                    <button
                      className="add-student-button"
                      onClick={() => {
                        setShowAddForm(true);
                        setSelectedSection(null);
                        setMessage("");
                      }}
                      type="button"
                    >
                      + Add Student
                    </button>
                  </div>
                )}

                {showAddForm && (
                  <form className="add-student-form" onSubmit={addStudent}>
                    <h3>Add New Student</h3>

                    <div className="add-form-grid">
                      <div className="information-item">
                        <label className="info-label">FULL NAME</label>
                        <input
                          required
                          value={newStudent.name}
                          onChange={(e) =>
                            setNewStudent({
                              ...newStudent,
                              name: e.target.value,
                            })
                          }
                          placeholder="Enter full name"
                        />
                      </div>

                      <div className="information-item">
                        <label className="info-label">STUDENT ID</label>
                        <input
                          required
                          value={newStudent.studentId}
                          onChange={(e) =>
                            setNewStudent({
                              ...newStudent,
                              studentId: e.target.value,
                            })
                          }
                          placeholder="Enter student ID"
                        />
                      </div>

                      <div className="information-item">
                        <label className="info-label">COURSE</label>
                        <select
                          required
                          value={newStudent.course}
                          onChange={(e) =>
                            setNewStudent({
                              ...newStudent,
                              course: e.target.value,
                            })
                          }
                        >
                          <option value="">Select Course</option>
                          <option>
                            Bachelor of Science in Computer Science
                          </option>
                          <option>
                            Bachelor of Science in Information Technology
                          </option>
                          <option>
                            Bachelor of Science in Information Systems
                          </option>
                          <option>
                            Bachelor of Science in Hospitality Management
                          </option>
                        </select>
                      </div>

                      <div className="information-item">
                        <label className="info-label">YEAR LEVEL</label>
                        <select
                          required
                          value={newStudent.yearLevel}
                          onChange={(e) =>
                            setNewStudent({
                              ...newStudent,
                              yearLevel: e.target.value,
                            })
                          }
                        >
                          <option value="">Select Year</option>
                          <option>1st Year</option>
                          <option>2nd Year</option>
                          <option>3rd Year</option>
                          <option>4th Year</option>
                          
                        </select>
                      </div>

                      <div className="information-item">
                        <label className="info-label">SECTION</label>
                        <input
                          required
                          value={newStudent.section}
                          onChange={(e) =>
                            setNewStudent({
                              ...newStudent,
                              section: e.target.value,
                            })
                          }
                          placeholder="Enter section"
                        />
                      </div>

                      <div className="information-item">
                        <label className="info-label">EMAIL ADDRESS</label>
                        <input
                          type="email"
                          required
                          value={newStudent.email}
                          onChange={(e) =>
                            setNewStudent({
                              ...newStudent,
                              email: e.target.value,
                            })
                          }
                          placeholder="Enter email address"
                        />
                      </div>
                    </div>

                    {message && (
                      <p className="form-message">{message}</p>
                    )}

                    <div className="form-actions">
                      <button
                        className="save-button"
                        type="submit"
                      >
                        Save Student
                      </button>

                      <button
                        className="cancel-button"
                        type="button"
                        onClick={() => {
                          setShowAddForm(false);
                          setMessage("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {!showAddForm && (
                  <>
                    <div className="student-filters">
                      <input
                        className="search-input"
                        placeholder="Search by name or student ID..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />

                      <select
                        value={courseFilter}
                        onChange={(e) => setCourseFilter(e.target.value)}
                      >
                        <option>All Courses</option>
                        <option>
                          Bachelor of Science in Computer Science
                        </option>
                        <option>
                          Bachelor of Science in Information Technology
                        </option>
                        <option>
                          Bachelor of Science in Information Systems
                        </option>
                        <option>
                          Bachelor of Science in Hospitality Management
                        </option>
                      </select>

                      <select
                        value={yearFilter}
                        onChange={(e) => setYearFilter(e.target.value)}
                      >
                        <option>All Years</option>
                        <option>1st Year</option>
                        <option>2nd Year</option>
                        <option>3rd Year</option>
                        <option>4th Year</option>
                      </select>
                    </div>

                    <div className="student-list">
                      {isLoading ? (
                        <div className="empty-state">
                          <p>Loading students...</p>
                        </div>
                      ) : filteredStudents.length > 0 ? (
                        filteredStudents.map((student) => (
                          <div className="student-row" key={student.id}>
                            <div className="student-list-avatar">
                              {initials(student.name)}
                            </div>

                            <div className="student-list-info">
                              <h3>{student.name}</h3>
                              <p>
                                {student.studentId} · {student.course}
                              </p>
                              <span>
                                {student.yearLevel} · {student.section}
                              </span>
                            </div>

                            <div className="student-row-actions">
                              <button
                                className="view-button"
                                onClick={() => openProfile(student)}
                                type="button"
                              >
                                View Profile
                              </button>

                              <button
                                className="delete-button"
                                onClick={() => deleteStudent(student)}
                                type="button"
                                aria-label={`Delete ${student.name}`}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="empty-state">
                          <h3>No students found</h3>
                          <p>Try changing your search or filters.</p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>
            </>
          )}

          {activePage === "Profile" && selectedStudent && (
            <>
              <div className="page-heading">
                <p className="breadcrumb">
                  <button
                    className="breadcrumb-button"
                    onClick={returnToStudentList}
                    type="button"
                  >
                    All Students
                  </button>
                  {" / Profile"}
                </p>
                <h1>Student Profile</h1>
                <p className="page-description">
                  View and manage student information.
                </p>
              </div>

              <section className="profile-card">
                <div className="profile-banner">
                  <span className="banner-label">
                    STUDENT INFORMATION
                  </span>
                </div>

                <div className="profile-content">
                  <div className="profile-top">
                    <div className="profile-picture">
                      <span>{initials(selectedStudent.name)}</span>
                    </div>

                    <div className="profile-heading">
                      <h2>{selectedStudent.name}</h2>
                      <p>{selectedStudent.course}</p>

                      <span className="status-badge">
                        <span className="status-dot"></span>
                        Active Student
                      </span>
                    </div>

                    <button
                      className="edit-button"
                      onClick={() => setIsEditing(!isEditing)}
                      type="button"
                    >
                      {isEditing ? "Cancel" : "Edit Profile"}
                    </button>
                  </div>

                  <div className="section-divider"></div>

                  <div className="section-heading">
                    <h3>Personal Information</h3>
                    <p>Student details</p>
                  </div>

                  <div className="information-grid">
                    <div className="information-item">
                      <span className="info-label">FULL NAME</span>
                      {isEditing ? (
                        <input
                          value={selectedStudent.name}
                          onChange={(e) =>
                            updateStudent("name", e.target.value)
                          }
                        />
                      ) : (
                        <p>{selectedStudent.name}</p>
                      )}
                    </div>

                    <div className="information-item">
                      <span className="info-label">STUDENT ID</span>
                      {isEditing ? (
                        <input
                          value={selectedStudent.studentId}
                          onChange={(e) =>
                            updateStudent("studentId", e.target.value)
                          }
                        />
                      ) : (
                        <p>{selectedStudent.studentId}</p>
                      )}
                    </div>

                    <div className="information-item">
                      <span className="info-label">COURSE</span>
                      {isEditing ? (
                        <input
                          value={selectedStudent.course}
                          onChange={(e) =>
                            updateStudent("course", e.target.value)
                          }
                        />
                      ) : (
                        <p>{selectedStudent.course}</p>
                      )}
                    </div>

                    <div className="information-item">
                      <span className="info-label">YEAR LEVEL</span>
                      {isEditing ? (
                        <select
                          value={selectedStudent.yearLevel}
                          onChange={(e) =>
                            updateStudent("yearLevel", e.target.value)
                          }
                        >
                          <option>1st Year</option>
                          <option>2nd Year</option>
                          <option>3rd Year</option>
                          <option>4th Year</option>
                          
                        </select>
                      ) : (
                        <p>{selectedStudent.yearLevel}</p>
                      )}
                    </div>

                    <div className="information-item">
                      <span className="info-label">SECTION</span>
                      {isEditing ? (
                        <input
                          value={selectedStudent.section}
                          onChange={(e) =>
                            updateStudent("section", e.target.value)
                          }
                        />
                      ) : (
                        <p>{selectedStudent.section}</p>
                      )}
                    </div>

                    <div className="information-item">
                      <span className="info-label">EMAIL ADDRESS</span>
                      {isEditing ? (
                        <input
                          type="email"
                          value={selectedStudent.email}
                          onChange={(e) =>
                            updateStudent("email", e.target.value)
                          }
                        />
                      ) : (
                        <p>{selectedStudent.email}</p>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <button
                      className="save-button"
                      onClick={saveStudentChanges}
                      type="button"
                    >
                      Save Changes
                    </button>
                  )}
                </div>
              </section>

              <div className="profile-actions">
                <button
                  className="cancel-button"
                  onClick={returnToStudentList}
                  type="button"
                >
                  Back to All Students
                </button>
              </div>
            </>
          )}

          {activePage === "Settings" && (
            <>
              <div className="page-heading">
                <p className="breadcrumb">Dashboard / Settings</p>
                <h1>Settings</h1>
                <p className="page-description">
                  Student portal settings.
                </p>
              </div>

              <div className="settings-card">
                <div className="settings-card-heading">
                  <h2>Portal overview</h2>
                  <p>Account details, appearance, and student directory.</p>
                </div>

                <div className="settings-overview-grid">
                  <section className="settings-overview-item">
                    <span className="settings-overview-label">
                      PORTAL ADMINISTRATOR
                    </span>
                    <h3>Student Portal</h3>
                    <p>Administrator</p>
                  </section>

                  <section className="settings-overview-item">
                    <span className="settings-overview-label">APPEARANCE</span>
                    <h3>{isDarkMode ? "Dark mode" : "Light mode"}</h3>
                    <p>Change the theme using the toggle in the top bar.</p>
                  </section>

                  <section className="settings-overview-item">
                    <span className="settings-overview-label">
                      STUDENT DIRECTORY
                    </span>
                    <h3>
                      {isLoading
                        ? "Loading..."
                        : `${students.length} student${students.length === 1 ? "" : "s"}`}
                    </h3>
                    <p>
                      {isLoading
                        ? "Loading directory details."
                        : `${courseCount} course${courseCount === 1 ? "" : "s"} represented`}
                    </p>
                    <button
                      className="settings-back-button"
                      onClick={goToAllStudents}
                      type="button"
                    >
                      Manage students
                    </button>
                  </section>
                </div>
              </div>
            </>
          )}

          <footer className="footer">
            Student Portal · Student Information System
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
