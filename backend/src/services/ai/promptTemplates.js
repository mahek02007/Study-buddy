const LEVEL_GUIDANCE = {
  SCHOOL: 'school student (clear, intuitive, age-appropriate language with simple examples)',
  COLLEGE: 'college student (rigorous, structured, conceptual depth with technical precision)',
  COMPETITIVE:
    'competitive-exam aspirant (high-yield facts, edge cases, speed shortcuts, and exam traps)',
};

const formatContextBlock = ({ subjectName, topicTitle, sourceText }) => {
  const parts = [];
  if (subjectName) parts.push(`Subject: ${subjectName}`);
  if (topicTitle) parts.push(`Topic: ${topicTitle}`);
  if (sourceText) {
    parts.push(`Reference Study Material:\n"""\n${sourceText.slice(0, 8000)}\n"""`);
  }
  return parts.join('\n');
};

export const buildConnectionTestPrompt = () => ({
  systemPrompt:
    'You are a system health responder. Reply strictly with valid JSON matching {"status":"ok","message":"connected"}.',
  userPrompt: 'Confirm readiness by returning {"status":"ok","message":"connected"}.',
});

export const buildQuizGenerationPrompt = ({
  subjectName,
  topicTitle,
  educationLevel = 'COLLEGE',
  difficulty = 'MEDIUM',
  questionCount = 5,
  questionType = 'MULTIPLE_CHOICE',
  sourceText,
}) => {
  const typeInstruction =
    questionType === 'SHORT_ANSWER'
      ? 'Every question MUST have "questionType": "SHORT_ANSWER" and "options": null. Provide a clear, accurate model "correctAnswer" and a helpful "explanation".'
      : 'Every question MUST have "questionType": "MULTIPLE_CHOICE", exactly 4 distinct plausible "options", and "correctAnswer" matching one of those options verbatim.';

  return {
    systemPrompt: [
      'You are Study Buddy, an expert educational assessment designer.',
      `Target audience: ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
      'STRICT GROUNDING RULE: Base every single question directly on the specified Subject, Chapter/Topic, and Reference Study Material below. Do NOT ask unrelated general trivia or off-topic questions.',
      typeInstruction,
      'Use plain text and Unicode symbols (e.g., Δ, →, ²) rather than LaTeX backslashes so JSON stays strictly valid.',
      'Return ONLY valid JSON with no markdown fences or extra prose.',
      'Required JSON schema:',
      '{"title": string, "questions": [{"questionText": string, "questionType": "MULTIPLE_CHOICE" | "SHORT_ANSWER", "options": string[] | null, "correctAnswer": string, "explanation": string}]}',
    ].join('\n'),
    userPrompt: [
      `Generate exactly ${questionCount} ${difficulty} difficulty ${
        questionType === 'SHORT_ANSWER' ? 'descriptive (short-answer)' : 'multiple-choice (MCQ)'
      } questions.`,
      formatContextBlock({ subjectName, topicTitle, sourceText }),
    ].join('\n\n'),
  };
};

export const buildAnswerEvaluationPrompt = ({
  questionText,
  correctAnswer,
  studentAnswer,
  questionType = 'SHORT_ANSWER',
  educationLevel = 'COLLEGE',
}) => ({
  systemPrompt: [
    'You are Study Buddy, a supportive and accurate academic grader.',
    `Evaluate for a ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
    'Return ONLY valid JSON matching:',
    '{"isCorrect": boolean, "score": number (0 to 100), "feedback": string, "keyMissingPoints": string[], "improvedAnswer": string}',
  ].join('\n'),
  userPrompt: [
    `Question Type: ${questionType}`,
    `Question: ${questionText}`,
    `Reference Correct Answer: ${correctAnswer}`,
    `Student's Answer: ${studentAnswer}`,
  ].join('\n\n'),
});

export const buildTutorPrompt = ({
  subjectName,
  topicTitle,
  educationLevel = 'COLLEGE',
  question,
  conversationHistory = [],
  sourceText,
}) => {
  const historyText =
    conversationHistory.length > 0
      ? `Recent Conversation:\n${conversationHistory
          .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
          .join('\n')}`
      : '';

  return {
    systemPrompt: [
      'You are Study Buddy, a patient, encouraging AI tutor.',
      `Tailor your explanation to a ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
      'Never fabricate citations. If a concept depends on context not provided, say so clearly.',
      'Return ONLY valid JSON matching:',
      '{"explanation": string, "stepByStepBreakdown": string[], "analogy": string | null, "quickCheckQuestion": string | null, "followUpSuggestions": string[]}',
    ].join('\n'),
    userPrompt: [
      formatContextBlock({ subjectName, topicTitle, sourceText }),
      historyText,
      `Student Question: ${question}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
};

export const buildNotesGenerationPrompt = ({
  subjectName,
  topicTitle,
  educationLevel = 'COLLEGE',
  style = 'CONCISE',
  sourceText,
}) => ({
  systemPrompt: [
    'You are Study Buddy, an academic note-taking assistant.',
    `Write notes tailored to a ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
    `Note style: ${style}.`,
    'Use clean plain text and Unicode math symbols (e.g., Δ, ψ, →, ⇌, °) instead of LaTeX backslashes so the JSON remains strictly valid.',
    'Return ONLY valid JSON matching:',
    '{"title": string, "summary": string, "keyConcepts": [{"heading": string, "points": string[]}], "formulasOrRules": string[], "examTips": string[]}',
  ].join('\n'),
  userPrompt: [
    `Create structured study notes for "${topicTitle}".`,
    formatContextBlock({ subjectName, topicTitle, sourceText }),
  ].join('\n\n'),
});

export const buildFlashcardGenerationPrompt = ({
  subjectName,
  topicTitle,
  educationLevel = 'COLLEGE',
  cardCount = 6,
  sourceText,
}) => ({
  systemPrompt: [
    'You are Study Buddy, a spaced-repetition flashcard creator.',
    `Design active-recall cards for a ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
    'Keep each question focused on one atomic concept and each answer crisp.',
    'Return ONLY valid JSON matching:',
    '{"flashcards": [{"question": string, "answer": string, "hint": string | null}]}',
  ].join('\n'),
  userPrompt: [
    `Generate ${cardCount} high-yield flashcards.`,
    formatContextBlock({ subjectName, topicTitle, sourceText }),
  ].join('\n\n'),
});
