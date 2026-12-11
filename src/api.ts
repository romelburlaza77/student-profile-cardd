export type Student = {
  id: number;
  name: string;
  studentId: string;
  course: string;
  yearLevel: string;
  section: string;
  email: string;
};

export type StudentInput = Omit<Student, "id">;

async function request(
  path: string,
  options?: RequestInit
): Promise<unknown> {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  const result: unknown = await response.json();

  if (!response.ok) {
    if (
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
    ) {
      throw new Error(result.error);
    }

    throw new Error(`Request failed with status ${response.status}.`);
  }

  return result;
}

function isStudent(value: unknown): value is Student {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "name" in value &&
    typeof value.name === "string" &&
    "studentId" in value &&
    typeof value.studentId === "string" &&
    "course" in value &&
    typeof value.course === "string" &&
    "yearLevel" in value &&
    typeof value.yearLevel === "string" &&
    "section" in value &&
    typeof value.section === "string" &&
    "email" in value &&
    typeof value.email === "string"
  );
}

function parseStudent(value: unknown): Student {
  if (!isStudent(value)) {
    throw new Error("The API returned an invalid student record.");
  }
  return value;
}

export async function getStudents(): Promise<Student[]> {
  const result = await request("/api/students");
  if (!Array.isArray(result)) {
    throw new Error("The API returned an invalid student list.");
  }
  return result.map(parseStudent);
}

export async function createStudent(
  student: StudentInput
): Promise<Student> {
  const result = await request("/api/students", {
    method: "POST",
    body: JSON.stringify(student),
  });
  return parseStudent(result);
}

export async function updateStudent(
  id: number,
  student: StudentInput
): Promise<Student> {
  const result = await request(`/api/students/${id}`, {
    method: "PUT",
    body: JSON.stringify(student),
  });
  return parseStudent(result);
}

export async function deleteStudent(id: number): Promise<void> {
  await request(`/api/students/${id}`, {
    method: "DELETE",
  });
}
