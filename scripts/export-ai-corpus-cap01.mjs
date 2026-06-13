import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

const root = process.cwd();
const outputRoot = path.join('F:\\1_A_Disk_D\\khuong-binh\\TK\\google\\AI-Builder\\DATA-CAP-01');
const timestamp = new Date().toISOString().replace(/[:-]/g, '').replace(/T/, '-').slice(0, 15);
const exportDir = path.join(outputRoot, `export-${timestamp}`, 'cap-01');
const dataDir = path.join(root, 'src', 'data');

const subjectNames = {
  math: 'Toán',
  vietnamese: 'Tiếng Việt',
  nature: 'Tự nhiên & Xã hội',
  ethics: 'Đạo đức',
  english: 'Tiếng Anh',
  science: 'Khoa học',
  history_geo: 'Lịch sử & Địa lý',
  informatics: 'Tin học',
  art: 'Mỹ thuật',
};

const gradeLabels = {
  1: 'Lớp 1',
  2: 'Lớp 2',
  3: 'Lớp 3',
  4: 'Lớp 4',
  5: 'Lớp 5',
};

function walkDir(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walkDir(fullPath);
    return fullPath;
  });
}

function transpileTsSource(source, filePath) {
  const result = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.ES2022,
      isolatedModules: true,
      esModuleInterop: true,
    },
    fileName: filePath,
  });
  return result.outputText;
}

function extractExportsFromFile(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  if (filePath.endsWith('seedData.ts')) return {};
  const transpiled = transpileTsSource(source, filePath);
  const exportNames = [];
  const codeWithExports = transpiled.replace(/export\s+const\s+(\w+)\s*=/g, (match, exportName) => {
    exportNames.push(exportName);
    return `const ${exportName} =`;
  });
  const wrappedCode = `${codeWithExports}\n${exportNames.map((name) => `exports['${name}'] = ${name};`).join('\n')}`;
  const context = { exports: {} };
  try {
    vm.runInNewContext(wrappedCode, context, { filename: filePath });
  } catch (error) {
    throw new Error(`Failed to evaluate ${filePath}: ${error.message}`);
  }

  return context.exports;
}

function loadDataCollections() {
  const dataFiles = walkDir(dataDir).filter((f) => f.endsWith('.ts'));
  const lessons = [];
  const questions = [];

  for (const filePath of dataFiles) {
    const sourceText = fs.readFileSync(filePath, 'utf8');
    const hasLessonData = /grade\s*:\s*\d+/.test(sourceText) && /subjectCode\s*:\s*/.test(sourceText);
    const hasQuestionData = /questionText\s*:\s*/.test(sourceText) || /correctAnswer\s*:\s*/.test(sourceText);
    if (!hasLessonData && !hasQuestionData) continue;

    const exports = extractExportsFromFile(filePath);
    for (const [exportName, value] of Object.entries(exports)) {
      if (!Array.isArray(value)) continue;
      if (value.length === 0) continue;
      const sample = value[0];
      if (sample && typeof sample === 'object' && 'grade' in sample && 'subjectCode' in sample) {
        if ('questionText' in sample || 'correctAnswer' in sample) {
          value.forEach((item) => {
            item.sourceFile = path.relative(root, filePath).replace(/\\/g, '/');
            questions.push(item);
          });
        } else if ('lessonCode' in sample || 'title' in sample) {
          value.forEach((item) => {
            item.sourceFile = path.relative(root, filePath).replace(/\\/g, '/');
            lessons.push(item);
          });
        }
      }
    }
  }

  return { lessons, questions };
}

function normalizeText(value) {
  if (value == null) return '';
  if (Array.isArray(value)) return value.join('\n');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value).trim();
}

function optionValueToString(opt, index) {
  if (typeof opt === 'string') return `${index + 1}. ${opt}`;
  if (typeof opt === 'number') return `${index + 1}. ${opt}`;
  if (opt == null) return `${index + 1}. ${String(opt)}`;
  if (typeof opt === 'object') {
    if ('key' in opt && 'text' in opt) return `${opt.key}. ${opt.text}`;
    if ('letter' in opt && 'answer' in opt) return `${opt.letter}. ${opt.answer}`;
    if ('value' in opt && 'label' in opt) return `${opt.value}. ${opt.label}`;
    if ('text' in opt) return `${index + 1}. ${opt.text}`;
    return `${index + 1}. ${JSON.stringify(opt)}`;
  }
  return `${index + 1}. ${String(opt)}`;
}

function parseOptions(question) {
  const optionArrays = [];
  if (question.options && Array.isArray(question.options)) optionArrays.push(question.options);
  if (question.optionsJson && typeof question.optionsJson === 'string') {
    try {
      const parsed = JSON.parse(question.optionsJson);
      if (Array.isArray(parsed)) optionArrays.push(parsed);
    } catch {
      optionArrays.push([question.optionsJson]);
    }
  }
  for (const opts of optionArrays) {
    if (opts.length === 0) continue;
    return opts.map(optionValueToString).join('\n');
  }
  return '';
}

function answerText(question) {
  if (question.correctAnswer != null && String(question.correctAnswer).trim()) {
    return String(question.correctAnswer).trim();
  }
  if (question.answer != null && String(question.answer).trim()) {
    return String(question.answer).trim();
  }
  return '';
}

function formatLessonBlock(lesson, lessonQuestions, grade) {
  const subjectName = subjectNames[lesson.subjectCode] || lesson.subjectCode;
  const lessonId = lesson.lessonCode || lesson.id;
  const chapter = lesson.unitCode || lesson.unitTitle || '';
  const summary = normalizeText(lesson.summarySimple || lesson.objective || '');
  const rule = normalizeText(lesson.tips || lesson.keyPoints || '');
  const examples = normalizeText(lesson.objective || lesson.tips || '');
  const questionsText = lessonQuestions.map((question, index) => {
    const questionText = normalizeText(question.questionText || question.question || '');
    const options = parseOptions(question);
    return [
      `Question ${index + 1}: ${questionText}`,
      options ? `Options:\n${options}` : '',
      `Correct answer: ${answerText(question)}`,
      `Explanation: ${normalizeText(question.explanationSimple || question.explanation || '')}`,
    ].filter(Boolean).join('\n');
  }).join('\n\n');

  return [
    '=== LESSON_START ===',
    'Cấp: 01',
    `Lớp: ${gradeLabels[grade] || grade}`,
    `Môn: ${subjectName}`,
    `Chương/Chủ đề: ${chapter}`,
    `Lesson ID: ${lessonId}`,
    `Bài: ${normalizeText(lesson.title || lesson.slug || lesson.lessonCode || '')}`,
    `Tóm tắt kiến thức: ${summary}`,
    `Quy tắc/Công thức nếu có: ${rule}`,
    `Ví dụ mẫu: ${examples}`,
    `Câu hỏi luyện tập: ${questionsText}`,
    `Đáp án: ${lessonQuestions.map((q) => answerText(q)).filter(Boolean).join(' | ')}`,
    `Giải thích: ${lessonQuestions.map((q) => normalizeText(q.explanationSimple || q.explanation || '')).filter(Boolean).join(' | ')}`,
    `Ghi chú AI: Xuất từ ${lesson.sourceFile}. Không bao gồm audio/hình ảnh.`,
    '=== LESSON_END ===',
    '',
  ].join('\n');
}

function ensureFolder(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function exportCorpus() {
  const { lessons, questions } = loadDataCollections();
  const lessonsByGrade = new Map();
  const questionsByLesson = new Map();

  for (const question of questions) {
    if (question.grade < 1 || question.grade > 5) continue;
    const key = `${question.grade}-${question.lessonId}`;
    if (!questionsByLesson.has(key)) questionsByLesson.set(key, []);
    questionsByLesson.get(key).push(question);
  }

  for (const lesson of lessons) {
    if (lesson.grade < 1 || lesson.grade > 5) continue;
    const grade = lesson.grade;
    const subject = lesson.subjectCode || 'unknown';
    const key = `${grade}-${subject}`;
    const existing = lessonsByGrade.get(key) || [];
    existing.push(lesson);
    lessonsByGrade.set(key, existing);
  }

  const gradeFolders = [1, 2, 3, 4, 5];
  ensureFolder(exportDir);

  const topIndex = [];
  let totalLessons = 0;
  let totalSubjects = new Set();
  const fileSummaries = [];

  for (const grade of gradeFolders) {
    const gradeLessons = [...lessonsByGrade.entries()]
      .filter(([key]) => key.startsWith(`${grade}-`))
      .sort();
    if (!gradeLessons.length) continue;

    const gradeDir = path.join(exportDir, `lop-0${grade}`);
    ensureFolder(gradeDir);
    const gradeFile = `lop-0${grade}-tong-hop.txt`;
    const gradePath = path.join(gradeDir, gradeFile);

    const indexEntries = [];
    const subjectOrder = gradeLessons.map(([key]) => key.split('-')[1]);
    const sortedLessons = gradeLessons.flatMap(([, lessonsArr]) => lessonsArr);
    sortedLessons.sort((a, b) => {
      const aSub = a.subjectCode || '';
      const bSub = b.subjectCode || '';
      if (aSub !== bSub) return aSub.localeCompare(bSub);
      return (a.sortOrder || a.id || 0) - (b.sortOrder || b.id || 0);
    });

    const blocks = sortedLessons.map((lesson) => {
      totalLessons += 1;
      totalSubjects.add(lesson.subjectCode);
      const questionsForLesson = questionsByLesson.get(`${lesson.grade}-${lesson.id}`) || [];
      indexEntries.push({
        cap: 'cap-01',
        grade: grade,
        subject: subjectNames[lesson.subjectCode] || lesson.subjectCode,
        lessonId: lesson.lessonCode || String(lesson.id),
        lessonTitle: lesson.title || lesson.slug || '',
        sourceFile: lesson.sourceFile || '',
        lessonOrder: lesson.sortOrder || lesson.id || 0,
      });
      return formatLessonBlock(lesson, questionsForLesson, grade);
    });

    const fileContent = blocks.join('\n');
    fs.writeFileSync(gradePath, fileContent, 'utf8');
    fs.writeFileSync(path.join(gradeDir, 'index.json'), JSON.stringify(indexEntries, null, 2), 'utf8');
    const stats = fs.statSync(gradePath);
    fileSummaries.push({ grade, path: gradePath, bytes: stats.size, lessons: sortedLessons.length });
    topIndex.push({ grade, folder: `lop-0${grade}`, file: gradeFile, lessons: sortedLessons.length });
  }

  fs.writeFileSync(path.join(exportDir, 'index.json'), JSON.stringify({ cap: 'cap-01', grades: topIndex }, null, 2), 'utf8');

  console.log(`Export folder: ${exportDir}`);
  console.log(`Grades exported: ${topIndex.length}`);
  console.log(`Subjects: ${Array.from(totalSubjects).length}`);
  console.log(`Lessons total: ${totalLessons}`);
  console.log(`Output files: ${topIndex.length * 2 + 1}`);
  console.log('File sizes:');
  for (const summary of fileSummaries) {
    console.log(`  lop-0${summary.grade}-tong-hop.txt: ${summary.bytes} bytes (${summary.lessons} lessons)`);
  }
  const topIndexStats = fs.statSync(path.join(exportDir, 'index.json'));
  console.log(`  index.json: ${topIndexStats.size} bytes`);

  if (fileSummaries.length) {
    console.log('Example block:');
    console.log('---');
    const sampleGradeDir = path.join(exportDir, `lop-01`);
    const sampleFile = path.join(sampleGradeDir, 'lop-01-tong-hop.txt');
    if (fs.existsSync(sampleFile)) {
      const sampleContent = fs.readFileSync(sampleFile, 'utf8');
      const sampleBlock = sampleContent.split('=== LESSON_END ===')[0] + '=== LESSON_END ===';
      console.log(sampleBlock.split('\n').slice(0, 35).join('\n'));
    }
  }
}

exportCorpus();
