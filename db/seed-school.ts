import { getTableName, is, sql } from "drizzle-orm";
import {
  PgTable,
  type PgAsyncDatabase,
  type PgQueryResultHKT,
} from "drizzle-orm/pg-core";
import * as t from "./schema";

// Works with any async Drizzle Postgres driver, so the same seed can run
// against Neon in development or an in-memory database in tests.
export type SeedDb = PgAsyncDatabase<PgQueryResultHKT>;

// The sample school's "today": Poush 2, 2083 BS. Everything is relative to it,
// so the data is identical on every run.
const AS_OF = "2026-12-17";
const SCHOOL = "Himalayan Model School";

const BS_MONTH_NAMES = [
  "Baisakh", "Jestha", "Ashadh", "Shrawan", "Bhadra", "Ashwin",
  "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra",
];

// Published BS 2083 calendar: [days, Gregorian start date].
const BS_2083: [number, string][] = [
  [31, "2026-04-14"], [31, "2026-05-15"], [32, "2026-06-15"],
  [31, "2026-07-17"], [31, "2026-08-17"], [30, "2026-09-17"],
  [30, "2026-10-17"], [30, "2026-11-16"], [29, "2026-12-16"],
  [30, "2027-01-14"], [30, "2027-02-13"], [30, "2027-03-15"],
];

// Illustrative holidays; the school maintains the real list in the app.
const HOLIDAY_RANGES: [string, string, string][] = [
  ["2026-09-19", "2026-09-19", "Constitution Day"],
  ["2026-10-18", "2026-10-24", "Dashain break"],
  ["2026-11-07", "2026-11-11", "Tihar break"],
  ["2026-12-25", "2026-12-25", "Christmas Day"],
  ["2026-12-30", "2026-12-30", "Tamu Lhosar"],
  ["2027-01-11", "2027-01-11", "Prithvi Jayanti"],
];

const GRADES: [string, number][] = [
  ["A+", 90], ["A", 80], ["B+", 70], ["B", 60],
  ["C+", 50], ["C", 40], ["D", 30], ["E", 0],
];

const FIRST_NAMES = [
  "Aarav", "Anisha", "Bibek", "Binita", "Dipesh", "Elina", "Gaurav", "Hira",
  "Isha", "Kiran", "Laxmi", "Manish", "Nabin", "Olina", "Pratik", "Rashmi",
  "Sagar", "Sita", "Tenzin", "Utsav", "Yamuna", "Anil", "Bishal", "Chandra",
  "Deepa", "Esha", "Furba", "Gita", "Hemant", "Janaki",
];
const LAST_NAMES = [
  "Sharma", "Thapa", "Gurung", "Shrestha", "Adhikari", "Karki", "Rai",
  "Tamang", "Poudel", "Basnet", "Magar", "Khadka", "Bhandari", "Limbu",
  "Acharya",
];
const GUARDIAN_FIRST_NAMES = [
  "Ram", "Sunita", "Krishna", "Maya", "Hari", "Radha", "Bishnu", "Kamala",
];

const SUBJECTS = ["Maths", "Science", "English", "Nepali", "Social Studies"];
const CLASSES = ["Grade 8 A", "Grade 9 A"];
const STUDENTS_PER_CLASS = 15;

// Teacher index teaching each subject in each class.
const SUBJECT_TEACHER: Record<string, number[]> = {
  "Grade 8 A": [0, 1, 2, 2, 2],
  "Grade 9 A": [0, 1, 3, 3, 3],
};

const CLUBS: [string, string][] = [
  ["Football Club", "sports"],
  ["Basketball Club", "sports"],
  ["Karate Club", "sports"],
  ["Music Club", "music"],
  ["Art Club", "arts"],
  ["Debate Club", "speaking"],
  ["Science Club", "science"],
];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const parse = (d: string) => new Date(`${d}T00:00:00Z`);
const fmt = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: string, n: number) =>
  fmt(new Date(parse(d).getTime() + n * 86_400_000));
const weekday = (d: string) => parse(d).getUTCDay();
const daysAgo = (n: number) =>
  new Date(parse(AS_OF).getTime() + 12 * 3_600_000 - n * 86_400_000);

function* dateRange(from: string, to: string) {
  for (let d = from; d <= to; d = addDays(d, 1)) yield d;
}

function chunk<T>(rows: T[], size = 400): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

async function insertAll<R extends Record<string, unknown>>(
  db: SeedDb,
  table: PgTable,
  rows: R[],
) {
  for (const part of chunk(rows)) {
    await db.insert(table).values(part as never);
  }
}

async function resetDatabase(db: SeedDb) {
  const tables = (Object.values(t) as unknown[])
    .filter((v): v is PgTable => is(v, PgTable))
    .map((table) => `"${getTableName(table)}"`);
  await db.execute(
    sql.raw(`TRUNCATE TABLE ${tables.join(", ")} RESTART IDENTITY CASCADE`),
  );
}

export async function seedSchool(db: SeedDb, options: { reset: boolean }) {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(t.users);
  if (n > 0) {
    if (!options.reset) {
      throw new Error(
        "Database already has data. Re-run with --reset to wipe and reseed.",
      );
    }
    await resetDatabase(db);
  }

  const rng = mulberry32(2083);

  // ---- Grade scale and settings
  const gradeRows = await db
    .insert(t.gradeScale)
    .values(
      GRADES.map(([letter, minPercent], i) => ({
        letter,
        rank: i + 1,
        minPercent: String(minPercent),
      })),
    )
    .returning();
  const gradeByLetter = new Map(gradeRows.map((g) => [g.letter, g]));
  const gradeById = new Map(gradeRows.map((g) => [g.id, g]));
  const gradeFor = (percent: number) =>
    gradeRows
      .slice()
      .sort((a, b) => Number(b.minPercent) - Number(a.minPercent))
      .find((g) => percent >= Number(g.minPercent))!;
  const cutoff = gradeByLetter.get("B")!;
  const isLow = (gradeId: number) => gradeById.get(gradeId)!.rank > cutoff.rank;

  await db.insert(t.schoolSettings).values({
    schoolName: SCHOOL,
    recommendationCutoffGradeId: cutoff.id,
  });

  // ---- Calendar
  await insertAll(
    db,
    t.bsMonths,
    BS_2083.map(([daysInMonth, startsOn], i) => ({
      bsYear: 2083,
      bsMonth: i + 1,
      daysInMonth,
      startsOn,
    })),
  );

  const holidayDates = new Set<string>();
  const holidayRows: { date: string; name: string }[] = [];
  for (const [from, to, name] of HOLIDAY_RANGES) {
    for (const date of dateRange(from, to)) {
      holidayDates.add(date);
      holidayRows.push({ date, name });
    }
  }
  await insertAll(db, t.schoolHolidays, holidayRows);

  const [year] = await db
    .insert(t.academicYears)
    .values({ name: "2083", startsOn: "2026-04-14", endsOn: "2027-04-13" })
    .returning();
  const termRows = await db
    .insert(t.terms)
    .values([
      { academicYearId: year.id, name: "Term 1", startsOn: "2026-04-14", endsOn: "2026-10-16" },
      { academicYearId: year.id, name: "Term 2", startsOn: "2026-10-17", endsOn: "2027-01-13" },
      { academicYearId: year.id, name: "Term 3", startsOn: "2027-01-14", endsOn: "2027-04-13" },
    ])
    .returning();
  const [term1, term2] = termRows;

  // ---- People
  const staff = await db
    .insert(t.users)
    .values([
      { fullName: "Sushila Pandey", email: "sushila.pandey@example.com", role: "coordinator", isAdmin: true },
      { fullName: "Rajan Koirala", email: "rajan.koirala@example.com", role: "teacher" },
      { fullName: "Mina Basnet", email: "mina.basnet@example.com", role: "teacher" },
      { fullName: "Suresh Dahal", email: "suresh.dahal@example.com", role: "teacher" },
      { fullName: "Pema Sherpa", email: "pema.sherpa@example.com", role: "teacher" },
      { fullName: "Dr. Anup Regmi", email: "anup.regmi@example.com", role: "judge" },
      { fullName: "Kabita Joshi", email: "kabita.joshi@example.com", role: "judge" },
    ])
    .returning();
  const [coordinator, ...rest] = staff;
  const teachers = rest.slice(0, 4);
  const judges = rest.slice(4);

  const studentValues = Array.from(
    { length: CLASSES.length * STUDENTS_PER_CLASS },
    (_, i) => {
      const first = FIRST_NAMES[i];
      const last = LAST_NAMES[(i * 4 + 1) % LAST_NAMES.length];
      return {
        fullName: `${first} ${last}`,
        email: `${first}.${last}.${i + 1}@example.com`.toLowerCase(),
        role: "student" as const,
        studentCode: `S2083-${String(i + 1).padStart(3, "0")}`,
        last,
      };
    },
  );
  const students = await db
    .insert(t.users)
    .values(
      studentValues.map((s) => ({
        fullName: s.fullName,
        email: s.email,
        role: s.role,
        studentCode: s.studentCode,
      })),
    )
    .returning();

  await insertAll(
    db,
    t.guardians,
    students.map((s, i) => ({
      studentId: s.id,
      name: `${GUARDIAN_FIRST_NAMES[i % GUARDIAN_FIRST_NAMES.length]} ${studentValues[i].last}`,
      // Obviously fake numbers; SMS test mode is also on by default.
      primaryPhone: `980000${1000 + i}`,
      secondaryPhone: i % 3 === 0 ? `981000${1000 + i}` : null,
    })),
  );

  // ---- Classes, teachers, enrollment
  const classRows = await db
    .insert(t.classes)
    .values(CLASSES.map((name) => ({ academicYearId: year.id, name })))
    .returning();
  const classIdByName = new Map(classRows.map((c) => [c.name, c.id]));

  const classOf = (i: number) => CLASSES[Math.floor(i / STUDENTS_PER_CLASS)];
  const teachersOfClass = (name: string) => [
    ...new Set(SUBJECT_TEACHER[name]),
  ];
  await insertAll(
    db,
    t.classTeachers,
    CLASSES.flatMap((name) =>
      teachersOfClass(name).map((ti) => ({
        classId: classIdByName.get(name)!,
        teacherId: teachers[ti].id,
      })),
    ),
  );

  // The last student joined partway through Mangsir.
  const lateJoiner = students.length - 1;
  const lateJoinDate = "2026-11-25";
  const enrolledOn = (i: number) => (i === lateJoiner ? lateJoinDate : year.startsOn);
  await insertAll(
    db,
    t.enrollments,
    students.map((s, i) => ({
      studentId: s.id,
      classId: classIdByName.get(classOf(i))!,
      enrolledOn: enrolledOn(i),
    })),
  );

  // ---- Subjects and exams
  const subjectRows = await db
    .insert(t.subjects)
    .values(SUBJECTS.map((name) => ({ name })))
    .returning();

  type ExamSeed = {
    name: string;
    termId: number;
    heldOn: string;
    fullMarks: number;
    subjectIndexes: number[];
  };
  const examPlans: ExamSeed[] = [
    { name: "First Terminal", termId: term1.id, heldOn: "2026-10-05", fullMarks: 100, subjectIndexes: [0, 1, 2, 3, 4] },
    { name: "Unit Test 2", termId: term2.id, heldOn: "2026-12-07", fullMarks: 50, subjectIndexes: [0, 1] },
  ];
  const examValues = CLASSES.flatMap((className) =>
    examPlans.flatMap((plan) =>
      plan.subjectIndexes.map((si) => ({
        name: plan.name,
        classId: classIdByName.get(className)!,
        subjectId: subjectRows[si].id,
        termId: plan.termId,
        fullMarks: String(plan.fullMarks),
        heldOn: plan.heldOn,
        createdBy: teachers[SUBJECT_TEACHER[className][si]].id,
      })),
    ),
  );
  const examRows = await db.insert(t.exams).values(examValues).returning();

  const ability = students.map((_, i) => {
    const base = 58 + rng() * 38;
    return i % 4 === 1 ? base - 16 : base;
  });
  const markValues: {
    examId: number;
    studentId: number;
    marksObtained: string;
    gradeId: number;
    enteredBy: number;
    percent: number;
  }[] = [];
  for (const exam of examRows) {
    const full = Number(exam.fullMarks);
    students.forEach((s, i) => {
      if (classIdByName.get(classOf(i)) !== exam.classId) return;
      const percent = Math.max(
        12,
        Math.min(99, Math.round(ability[i] + (rng() - 0.5) * 18)),
      );
      markValues.push({
        examId: exam.id,
        studentId: s.id,
        marksObtained: ((percent * full) / 100).toFixed(2),
        gradeId: gradeFor(percent).id,
        enteredBy: exam.createdBy,
        percent,
      });
    });
  }
  const markRows: { id: number; examId: number; studentId: number; gradeId: number; marksObtained: string }[] = [];
  for (const part of chunk(markValues)) {
    markRows.push(
      ...(await db
        .insert(t.marks)
        .values(
          part.map((m) => ({
            examId: m.examId,
            studentId: m.studentId,
            marksObtained: m.marksObtained,
            gradeId: m.gradeId,
            enteredBy: m.enteredBy,
          })),
        )
        .returning()),
    );
  }

  // ---- Attendance
  const classOfStudentId = new Map(students.map((s, i) => [s.id, classOf(i)]));
  const isSchoolDay = (d: string) => weekday(d) !== 6 && !holidayDates.has(d);
  const lowKartik = new Set([3, 11, 22]);
  const lowMangsir = new Set([3, 9, 17, 26]);
  // A whole class's register was never filled in for this Mangsir day.
  const gapDay = "2026-12-03";
  const gapClass = "Grade 9 A";

  type Attendance = { studentId: number; date: string; status: "present" | "absent" | "not_recorded"; recordedBy: number };
  const attendance: Attendance[] = [];
  for (const date of dateRange("2026-10-17", AS_OF)) {
    if (!isSchoolDay(date)) continue;
    students.forEach((s, i) => {
      if (date < enrolledOn(i)) return;
      const className = classOf(i);
      const recordedBy = teachers[SUBJECT_TEACHER[className][0]].id;
      if (date === gapDay && className === gapClass) {
        // Half explicit "not recorded", half simply missing.
        if (i % 2 === 0) attendance.push({ studentId: s.id, date, status: "not_recorded", recordedBy });
        return;
      }
      const inKartik = date <= "2026-11-15";
      const low = inKartik ? lowKartik.has(i) : lowMangsir.has(i);
      const absent = rng() < (low ? 0.45 : 0.05);
      attendance.push({ studentId: s.id, date, status: absent ? "absent" : "present", recordedBy });
    });
  }
  await insertAll(db, t.attendanceRecords, attendance);

  // Per-student month figures, judged only on days the student was enrolled.
  function monthFigures(start: string, days: number) {
    const end = addDays(start, days - 1);
    const schoolDays = [...dateRange(start, end)].filter(isSchoolDay);
    return students.map((s, i) => {
      const enrolled = schoolDays.filter((d) => d >= enrolledOn(i));
      const rows = new Map(
        attendance.filter((a) => a.studentId === s.id).map((a) => [a.date, a.status]),
      );
      const present = enrolled.filter((d) => rows.get(d) === "present").length;
      const absent = enrolled.filter((d) => rows.get(d) === "absent").length;
      const notRecorded = enrolled.length - present - absent;
      const percent = present + absent === 0 ? 100 : (present / (present + absent)) * 100;
      return { student: s, index: i, present, absent, notRecorded, percent };
    });
  }
  const smsBody = (name: string, f: ReturnType<typeof monthFigures>[number], month: number) => {
    const body = `Dear guardian, ${name.split(" ")[0]} attended ${f.present} of ${f.present + f.absent} school days in ${BS_MONTH_NAMES[month - 1]} 2083 (${f.percent.toFixed(1)}%). The school minimum is 75%. - ${SCHOOL}`;
    if (body.length > 160) throw new Error(`SMS too long: ${body}`);
    return body;
  };

  // ---- Monthly SMS: Kartik (reviewed and sent), Mangsir (waiting on coordinator)
  const kartik = monthFigures(BS_2083[6][1], BS_2083[6][0]);
  const mangsir = monthFigures(BS_2083[7][1], BS_2083[7][0]);

  const [kartikBatch, mangsirBatch] = await db
    .insert(t.smsBatches)
    .values([
      {
        bsYear: 2083,
        bsMonth: 7,
        status: "approved",
        approvedBy: coordinator.id,
        approvedAt: new Date("2026-11-21T05:00:00Z"),
        createdAt: new Date("2026-11-20T02:00:00Z"),
      },
      {
        bsYear: 2083,
        bsMonth: 8,
        status: "open",
        lastRemindedAt: daysAgo(0),
        createdAt: new Date("2026-12-16T02:00:00Z"),
      },
    ])
    .returning();

  const kartikMessages = await db
    .insert(t.smsMessages)
    .values(
      kartik
        .filter((f) => f.percent < 75 && f.notRecorded === 0)
        .map((f) => ({
          batchId: kartikBatch.id,
          studentId: f.student.id,
          percentage: f.percent.toFixed(2),
          daysPresent: f.present,
          daysAbsent: f.absent,
          daysNotRecorded: f.notRecorded,
          body: smsBody(f.student.fullName, f, 7),
          approvalStatus: "approved" as const,
          approvedBy: coordinator.id,
          approvedAt: new Date("2026-11-21T05:00:00Z"),
        })),
    )
    .returning();

  // Gap students are held back unless the coordinator overrides; 17 is overridden.
  const mangsirCandidates = mangsir.filter(
    (f) => f.percent < 75 && (f.notRecorded === 0 || f.index === 17),
  );
  const mangsirMessages = await db
    .insert(t.smsMessages)
    .values(
      mangsirCandidates.map((f) => ({
        batchId: mangsirBatch.id,
        studentId: f.student.id,
        percentage: f.percent.toFixed(2),
        daysPresent: f.present,
        daysAbsent: f.absent,
        daysNotRecorded: f.notRecorded,
        unrecordedOverriddenBy: f.notRecorded > 0 ? coordinator.id : null,
        body: smsBody(f.student.fullName, f, 8),
        // The coordinator has already removed student 9 from the open list.
        approvalStatus: f.index === 9 ? ("removed" as const) : ("pending" as const),
      })),
    )
    .returning();

  const guardianPhones = new Map<number, string[]>(
    students.map((s, i) => [
      s.id,
      [`980000${1000 + i}`, ...(i % 3 === 0 ? [`981000${1000 + i}`] : [])],
    ]),
  );
  const deliveryValues: (typeof t.smsDeliveries.$inferInsert)[] = [];
  let deliveryCounter = 0;
  for (const message of kartikMessages) {
    for (const phone of guardianPhones.get(message.studentId)!) {
      const outcome = deliveryCounter++ % 4;
      const sentAt = new Date("2026-11-22T04:00:00Z");
      deliveryValues.push({
        messageId: message.id,
        phone,
        isTest: true,
        ...(outcome === 2
          ? { sendState: "failed", failureReason: "Number rejected by provider" }
          : {
              sendState: "sent",
              sentAt,
              providerMessageId: `test-${message.id}-${phone}`,
              deliveryResult: outcome === 3 ? "undelivered" : "delivered",
              resultAt: new Date(sentAt.getTime() + 60_000),
              failureReason: outcome === 3 ? "Handset unreachable" : null,
            }),
      });
    }
  }
  await insertAll(db, t.smsDeliveries, deliveryValues);

  // ---- Clubs, mentors, resources
  const clubRows = await db
    .insert(t.clubs)
    .values(CLUBS.map(([name, category]) => ({ name, category })))
    .returning();

  const mentorPlan: [number, number[]][] = [
    [0, [0, 1]],
    [1, [1]],
    [2, [2, 3, 4]],
  ];
  const mentorRows = await db
    .insert(t.mentors)
    .values(mentorPlan.map(([ti]) => ({ userId: teachers[ti].id })))
    .returning();
  await insertAll(
    db,
    t.mentorSubjects,
    mentorPlan.flatMap(([, subjectIdx], mi) =>
      subjectIdx.map((si) => ({
        mentorId: mentorRows[mi].id,
        subjectId: subjectRows[si].id,
      })),
    ),
  );

  const resourceRows = await db
    .insert(t.resources)
    .values(
      subjectRows.flatMap((subject) => [
        {
          subjectId: subject.id,
          kind: "note" as const,
          title: `${subject.name} revision notes`,
          description: `Chapter summaries for ${subject.name}.`,
        },
        {
          subjectId: subject.id,
          kind: "practice" as const,
          title: `${subject.name} practice set`,
          description: `Past questions and exercises for ${subject.name}.`,
        },
      ]),
    )
    .returning();

  // ---- Competitions
  const competitionRows = await db
    .insert(t.competitions)
    .values([
      { name: "Inter-class Quiz", startsOn: "2026-10-02", endsOn: "2026-10-02" },
      { name: "Annual Sports Day", startsOn: "2026-11-20", endsOn: "2026-11-21" },
      { name: "Science Exhibition", startsOn: "2026-12-18", endsOn: "2026-12-20" },
    ])
    .returning();
  const [quiz, sports, scienceFair] = competitionRows;
  await insertAll(db, t.competitionJudges, [
    { competitionId: quiz.id, judgeId: judges[0].id },
    { competitionId: sports.id, judgeId: judges[0].id },
    { competitionId: sports.id, judgeId: judges[1].id },
    { competitionId: scienceFair.id, judgeId: judges[1].id },
  ]);

  const quizStudents = [0, 1, 2, 3, 4, 15, 16, 17, 18, 19];
  const sportsStudents = [2, 5, 6, 7, 15, 20, 21, 22, 23];
  const fairStudents = [8, 9, 24, 25];
  const forcedLetter = new Map<string, string>([
    [`${sports.id}:5`, "C+"],
    [`${sports.id}:20`, "C"],
  ]);
  const randomLetter = () => ["A+", "A", "A", "B+", "B+", "B"][Math.floor(rng() * 6)];
  const participantRows: (typeof t.competitionParticipants.$inferInsert)[] = [];
  const ratedLetters = new Map<number, { letter: string; competition: string }[]>();
  const addParticipants = (
    competition: (typeof competitionRows)[number],
    indexes: number[],
    judgeId: number | null,
    ratedAt: Date | null,
  ) => {
    for (const i of indexes) {
      if (judgeId === null) {
        participantRows.push({ competitionId: competition.id, studentId: students[i].id });
        continue;
      }
      const letter = forcedLetter.get(`${competition.id}:${i}`) ?? randomLetter();
      participantRows.push({
        competitionId: competition.id,
        studentId: students[i].id,
        gradeId: gradeByLetter.get(letter)!.id,
        ratedBy: judgeId,
        ratedAt,
      });
      ratedLetters.set(i, [
        ...(ratedLetters.get(i) ?? []),
        { letter, competition: competition.name },
      ]);
    }
  };
  addParticipants(quiz, quizStudents, judges[0].id, new Date("2026-10-02T11:00:00Z"));
  addParticipants(sports, sportsStudents, judges[1].id, new Date("2026-11-21T11:00:00Z"));
  addParticipants(scienceFair, fairStudents, null, null);
  await insertAll(db, t.competitionParticipants, participantRows);

  // ---- Recommendation drafts, built the way the rules describe
  type DraftSeed = {
    values: typeof t.recommendationDrafts.$inferInsert;
    resourceIds: number[];
    clubIds: number[];
  };
  const drafts: DraftSeed[] = [];
  const mentorLoad = new Map(mentorRows.map((m) => [m.id, 0]));

  const examsByKey = new Map<string, typeof examRows>();
  for (const exam of examRows) {
    const key = `${exam.classId}:${exam.subjectId}`;
    examsByKey.set(key, [...(examsByKey.get(key) ?? []), exam]);
  }
  const markByKey = new Map(markRows.map((m) => [`${m.examId}:${m.studentId}`, m]));
  const letterOf = (gradeId: number) => gradeById.get(gradeId)!.letter;

  students.forEach((s, i) => {
    const classId = classIdByName.get(classOf(i))!;
    subjectRows.forEach((subject, si) => {
      const exams = (examsByKey.get(`${classId}:${subject.id}`) ?? []).sort((a, b) =>
        a.heldOn.localeCompare(b.heldOn),
      );
      const last = exams.at(-1);
      const lastMark = last && markByKey.get(`${last.id}:${s.id}`);
      if (!last || !lastMark || !isLow(lastMark.gradeId)) return;
      const before = exams.at(-2);
      const beforeMark = before && markByKey.get(`${before.id}:${s.id}`);
      const reason =
        `${subject.name}: ${letterOf(lastMark.gradeId)} on the last exam (${last.name})` +
        (beforeMark ? ` and ${letterOf(beforeMark.gradeId)} on the one before (${before.name})` : "");

      const mentor = mentorRows
        .filter((m, mi) => mentorPlan[mi][1].includes(si) && m.active)
        .sort((a, b) => mentorLoad.get(a.id)! - mentorLoad.get(b.id)!)[0];
      if (mentor) mentorLoad.set(mentor.id, mentorLoad.get(mentor.id)! + 1);

      drafts.push({
        values: {
          studentId: s.id,
          kind: "low_exam",
          subjectId: subject.id,
          reason,
          mentorId: mentor?.id ?? null,
        },
        resourceIds: resourceRows.filter((r) => r.subjectId === subject.id).map((r) => r.id),
        clubIds: [],
      });
    });

    const results = ratedLetters.get(i);
    if (results) {
      const lowResult = results.find((r) => isLow(gradeByLetter.get(r.letter)!.id));
      if (lowResult) {
        drafts.push({
          values: {
            studentId: s.id,
            kind: "low_extracurricular",
            reason: `Extracurricular: ${lowResult.letter} in ${lowResult.competition}`,
          },
          resourceIds: [],
          clubIds: [clubRows[i % clubRows.length].id, clubRows[(i + 3) % clubRows.length].id],
        });
      }
    } else {
      drafts.push({
        values: {
          studentId: s.id,
          kind: "never_participated",
          termId: term2.id,
          reason: `Has not taken part in any competition in academic year ${year.name}.`,
        },
        resourceIds: [],
        clubIds: [clubRows[i % clubRows.length].id],
      });
    }
  });

  const reviewerFor = (studentId: number) =>
    teachers[SUBJECT_TEACHER[classOfStudentId.get(studentId)!][0]];
  const rejectionReasons = [
    "Student already attends extra classes; suggestion not needed.",
    "Low result was due to illness; will retest instead.",
    "Student is already in this club.",
  ];
  let rejectionCounter = 0;
  // Spread review outcomes within each kind: 3 pending, 1 approved, 1 rejected.
  const seenPerKind = new Map<string, number>();
  const lockedIndex = drafts.findIndex((d) => d.values.kind === "low_exam");
  drafts.forEach((d, i) => {
    const n = seenPerKind.get(d.values.kind) ?? 0;
    seenPerKind.set(d.values.kind, n + 1);
    const slot = n % 5;
    if (slot <= 2) {
      d.values.createdAt = daysAgo(n % 3 === 0 ? 9 : 2);
    } else {
      const reviewer = reviewerFor(d.values.studentId);
      d.values.createdAt = daysAgo(6);
      d.values.reviewedBy = reviewer.id;
      d.values.reviewedAt = daysAgo(2);
      if (slot === 3) {
        d.values.status = "approved";
        if (d.values.mentorId && i % 2 === 1) {
          d.values.mentorConfirmedBy = coordinator.id;
          d.values.mentorConfirmedAt = daysAgo(1);
        }
      } else {
        d.values.status = "rejected";
        d.values.rejectionReason = rejectionReasons[rejectionCounter++ % rejectionReasons.length];
      }
    }
  });
  if (lockedIndex >= 0) {
    const d = drafts[lockedIndex];
    d.values.lockedBy = reviewerFor(d.values.studentId).id;
    d.values.lockedAt = daysAgo(0);
  }

  const draftRows = await db
    .insert(t.recommendationDrafts)
    .values(drafts.map((d) => d.values))
    .returning();
  await insertAll(
    db,
    t.draftResources,
    draftRows.flatMap((row, i) =>
      drafts[i].resourceIds.map((resourceId) => ({ draftId: row.id, resourceId })),
    ),
  );
  await insertAll(
    db,
    t.draftClubs,
    draftRows.flatMap((row, i) =>
      drafts[i].clubIds.map((clubId) => ({ draftId: row.id, clubId })),
    ),
  );
  if (lockedIndex >= 0) {
    await db.insert(t.draftNotes).values({
      draftId: draftRows[lockedIndex].id,
      body: "A new low result arrived while this draft was being edited.",
    });
  }

  // ---- Audit log
  const audit: (typeof t.auditLog.$inferInsert)[] = [];
  draftRows.forEach((row) => {
    if (row.status === "pending") return;
    audit.push({
      actorId: row.reviewedBy,
      action: row.status === "approved" ? "draft.approve" : "draft.reject",
      entityType: "recommendation_draft",
      entityId: String(row.id),
      before: { status: "pending" },
      after: { status: row.status, rejectionReason: row.rejectionReason },
      createdAt: row.reviewedAt ?? undefined,
    });
  });
  audit.push({
    actorId: coordinator.id,
    action: "sms_batch.approve",
    entityType: "sms_batch",
    entityId: String(kartikBatch.id),
    before: { status: "open" },
    after: { status: "approved", messages: kartikMessages.length },
    createdAt: new Date("2026-11-21T05:00:00Z"),
  });
  for (const message of mangsirMessages.filter((m) => m.approvalStatus === "removed")) {
    audit.push({
      actorId: coordinator.id,
      action: "sms_message.remove",
      entityType: "sms_message",
      entityId: String(message.id),
      before: { approvalStatus: "pending" },
      after: { approvalStatus: "removed" },
      createdAt: daysAgo(0),
    });
  }
  // A corrected mark: the log keeps the value it replaced.
  for (const mark of markRows.slice(0, 2)) {
    audit.push({
      actorId: markValues.find((m) => m.examId === mark.examId)!.enteredBy,
      action: "mark.update",
      entityType: "mark",
      entityId: String(mark.id),
      before: { marksObtained: (Number(mark.marksObtained) - 1).toFixed(2) },
      after: { marksObtained: mark.marksObtained },
      createdAt: daysAgo(10),
    });
  }
  await insertAll(db, t.auditLog, audit);

  return {
    students: students.length,
    marks: markRows.length,
    attendanceRows: attendance.length,
    drafts: draftRows.length,
    kartikMessages: kartikMessages.length,
    mangsirMessages: mangsirMessages.length,
    deliveries: deliveryValues.length,
  };
}
